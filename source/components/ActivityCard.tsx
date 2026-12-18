import AddRoundedIcon from "@mui/icons-material/AddRounded";
import {
  Autocomplete,
  Box,
  Button,
  Card,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState, type FormEvent } from "react";
import { activityKinds, burnedEnergy, type ActivityKind } from "../data/activities";
import { database, newId, type ActivityEntry } from "../database/database";
import type { Day } from "../database/hooks";
import type { DateText } from "../logic/dates";
import { formatNumber, formatNutrient, parseNumber } from "../logic/format";
import { vibrate } from "../native/device";
import { texts } from "../translations/cs";
import { BottomSheet } from "./BottomSheet";
import { FoodAvatar } from "./FoodAvatar";
import { useMessage } from "./MessageContext";
import { NumberField } from "./NumberField";
import { SwipeableRow } from "./SwipeableRow";

const defaultWeight = 70;

export function ActivityCard({ date, day }: { date: DateText; day: Day }) {
  const showMessage = useMessage();
  const [isAdding, setIsAdding] = useState(false);

  function remove(activity: ActivityEntry) {
    void database.activities.delete(activity.id);
    showMessage({
      text: texts.today.deleted(activity.name),
      onUndo: () => void database.activities.put(activity),
    });
  }

  return (
    <Card sx={{ mt: 2 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", pl: 2, pr: 1, py: 1 }}>
        <Typography sx={{ fontSize: 24 }} aria-hidden="true">
          🏃
        </Typography>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 650 }}>{texts.activity.title}</Typography>
          <Typography variant="body2" color="text.secondary">
            {day.activities.length === 0
              ? texts.activity.empty
              : formatNutrient("energy", day.summary.burnedEnergy)}
          </Typography>
        </Box>
        <IconButton color="primary" aria-label={texts.activity.add} onClick={() => setIsAdding(true)}>
          <AddRoundedIcon />
        </IconButton>
      </Stack>
      {day.activities.length > 0 && (
        <List disablePadding sx={{ borderTop: 1, borderColor: "divider" }}>
          {day.activities.map((activity, index) => (
            <SwipeableRow key={activity.id} onDelete={() => remove(activity)}>
              <ListItem divider={index < day.activities.length - 1} sx={{ gap: 1.5 }}>
                <FoodAvatar icon={activity.icon} size={36} />
                <ListItemText primary={activity.name} secondary={texts.common.minutes(activity.minutes)} />
                <Typography sx={{ fontWeight: 650 }}>{formatNutrient("energy", activity.energy)}</Typography>
              </ListItem>
            </SwipeableRow>
          ))}
        </List>
      )}
      {isAdding && (
        <ActivitySheet
          date={date}
          weightKg={day.settings.profile?.weightKg ?? defaultWeight}
          onClose={() => setIsAdding(false)}
        />
      )}
    </Card>
  );
}

interface ActivitySheetProps {
  date: DateText;
  weightKg: number;
  onClose: () => void;
}

function ActivitySheet({ date, weightKg, onClose }: ActivitySheetProps) {
  const [kind, setKind] = useState<ActivityKind | null>(activityKinds[0]);
  const [customName, setCustomName] = useState("");
  const [minutesText, setMinutesText] = useState("30");
  const [energyText, setEnergyText] = useState<string | null>(null);
  const minutes = parseNumber(minutesText) ?? 0;
  const estimate = kind ? burnedEnergy(kind.equivalent, weightKg, minutes) : 0;
  const shownEnergy = energyText ?? String(estimate);
  const energy = parseNumber(shownEnergy) ?? 0;
  const name = kind?.name ?? customName.trim();
  const isValid = name !== "" && minutes > 0 && minutes <= 1440 && energy >= 0 && energy <= 10_000;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!isValid) {
      return;
    }
    vibrate("medium");
    void database.activities.add({
      id: newId(),
      date,
      name,
      icon: kind?.icon ?? "🏅",
      minutes,
      energy: Math.round(energy),
      createdAt: Date.now(),
    });
    onClose();
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={texts.activity.add}
      actions={
        <Button
          type="submit"
          form="activityForm"
          variant="contained"
          size="large"
          fullWidth
          disabled={!isValid}
        >
          {texts.common.add}
        </Button>
      }
    >
      <form id="activityForm" onSubmit={submit}>
        <Autocomplete
          options={[...activityKinds, null]}
          value={kind}
          onChange={(_, value) => {
            setKind(value);
            setEnergyText(null);
          }}
          disableClearable={false}
          getOptionLabel={(option) => (option ? option.name : texts.activity.custom)}
          getOptionKey={(option) => option?.name ?? "custom"}
          renderOption={({ key, ...properties }, option) => (
            <li key={key} {...properties}>
              {option ? `${option.icon} ${option.name}` : `🏅 ${texts.activity.custom}`}
            </li>
          )}
          renderInput={(parameters) => (
            <TextField {...parameters} label={texts.activity.kind} placeholder={texts.activity.custom} />
          )}
        />
        {!kind && (
          <TextField
            label={texts.activity.name}
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 60 } }}
          />
        )}
        <Stack direction="row" spacing={1}>
          <NumberField
            label={texts.activity.minutes}
            value={minutesText}
            onChange={(value) => {
              setMinutesText(value);
              setEnergyText(null);
            }}
            isInteger
          />
          <NumberField label={texts.activity.energy} value={shownEnergy} onChange={setEnergyText} isInteger />
        </Stack>
        {kind && (
          <Typography variant="body2" color="text.secondary">
            {texts.activity.estimate(formatNumber(weightKg, 1))}
          </Typography>
        )}
      </form>
    </BottomSheet>
  );
}
