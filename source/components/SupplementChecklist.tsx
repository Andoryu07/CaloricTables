import { Checkbox, List, ListItemAvatar, ListItemButton, ListItemText } from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { database, type Supplement, type SupplementRecord } from "../database/database";
import { supplementRecordId, toggleSupplement } from "../database/operations";
import type { DateText } from "../logic/dates";
import { vibrate } from "../native/device";
import { FoodAvatar } from "./FoodAvatar";

export interface PlannedDose {
  supplement: Supplement;
  time: string;
  isDone: boolean;
}

export function plannedDoses(
  date: DateText,
  supplements: Supplement[],
  records: SupplementRecord[],
): PlannedDose[] {
  const done = new Set(records.map((record) => record.id));
  return supplements
    .filter((supplement) => supplement.isActive)
    .flatMap((supplement) =>
      supplement.times.map((time) => ({
        supplement,
        time,
        isDone: done.has(supplementRecordId(date, supplement.id, time)),
      })),
    )
    .sort(
      (first, second) =>
        first.time.localeCompare(second.time) ||
        first.supplement.name.localeCompare(second.supplement.name, "cs"),
    );
}

export function usePlannedDoses(date: DateText): PlannedDose[] | undefined {
  return useLiveQuery(async () => {
    const [supplements, records] = await Promise.all([
      database.supplements.toArray(),
      database.supplementRecords.where("date").equals(date).toArray(),
    ]);
    return plannedDoses(date, supplements, records);
  }, [date]);
}

export function SupplementChecklist({ date, doses }: { date: DateText; doses: PlannedDose[] }) {
  return (
    <List disablePadding>
      {doses.map(({ supplement, time, isDone }, index) => (
        <ListItemButton
          key={`${supplement.id}${time}`}
          divider={index < doses.length - 1}
          onClick={() => {
            vibrate(isDone ? "light" : "medium");
            void toggleSupplement(date, supplement, time);
          }}
          sx={{ opacity: isDone ? 0.65 : 1 }}
        >
          <ListItemAvatar>
            <FoodAvatar icon={supplement.icon} />
          </ListItemAvatar>
          <ListItemText
            primary={supplement.name}
            secondary={[time, supplement.dose].filter(Boolean).join(" · ")}
          />
          <Checkbox
            edge="end"
            checked={isDone}
            tabIndex={-1}
            slotProps={{ input: { "aria-label": `${supplement.name} ${time}` } }}
          />
        </ListItemButton>
      ))}
    </List>
  );
}
