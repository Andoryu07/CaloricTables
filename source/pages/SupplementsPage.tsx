import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import {
  Button,
  Card,
  CardContent,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { ConfirmationDialog } from "../components/ConfirmationDialog";
import { FoodAvatar } from "../components/FoodAvatar";
import { Meter } from "../components/Meter";
import { SectionHeader } from "../components/SectionHeader";
import { SupplementChecklist, usePlannedDoses } from "../components/SupplementChecklist";
import { SupplementSheet } from "../components/SupplementSheet";
import { database, type Supplement } from "../database/database";
import { useToday } from "../database/hooks";
import { updateReminders } from "../native/reminders";
import { texts } from "../translations/cs";
import { EmptyHint } from "./FoodsPage";

export function SupplementsPage() {
  const date = useToday();
  const doses = usePlannedDoses(date);
  const supplements = useLiveQuery(() => database.supplements.toArray());
  const [edited, setEdited] = useState<Supplement | "new" | null>(null);
  const [deleted, setDeleted] = useState<Supplement | null>(null);
  const doneCount = (doses ?? []).filter((dose) => dose.isDone).length;

  return (
    <>
      {doses && doses.length > 0 && (
        <>
          <Card>
            <CardContent>
              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 1 }}>
                <Typography variant="h6" component="h2">
                  {texts.supplements.today}
                </Typography>
                <Typography color="text.secondary">
                  {doneCount === doses.length
                    ? texts.supplements.everyDay
                    : texts.supplements.doneOf(doneCount, doses.length)}
                </Typography>
              </Stack>
              <Meter
                share={doneCount / doses.length}
                color="var(--color-energy)"
                label={texts.supplements.today}
              />
            </CardContent>
            <SupplementChecklist date={date} doses={doses} />
          </Card>
        </>
      )}

      <SectionHeader title={texts.supplements.manage} />
      {supplements?.length === 0 && <EmptyHint icon="💊" text={texts.supplements.empty} />}
      {supplements && supplements.length > 0 && (
        <Card>
          <List disablePadding>
            {[...supplements]
              .sort((first, second) => first.name.localeCompare(second.name, "cs"))
              .map((supplement, index) => (
                <ListItemButton
                  key={supplement.id}
                  divider={index < supplements.length - 1}
                  onClick={() => setEdited(supplement)}
                >
                  <ListItemAvatar>
                    <FoodAvatar icon={supplement.icon} />
                  </ListItemAvatar>
                  <ListItemText
                    primary={supplement.name}
                    secondary={[
                      supplement.dose,
                      supplement.isActive ? supplement.times.join(", ") : texts.supplements.paused,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                  <ChevronRightRoundedIcon color="action" />
                </ListItemButton>
              ))}
          </List>
        </Card>
      )}
      <Button
        variant="contained"
        size="large"
        fullWidth
        startIcon={<AddRoundedIcon />}
        onClick={() => setEdited("new")}
        sx={{ mt: 2 }}
      >
        {texts.supplements.add}
      </Button>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        {texts.supplements.disclaimer}
      </Typography>

      {edited && (
        <SupplementSheet
          key={edited === "new" ? "new" : edited.id}
          original={edited === "new" ? null : edited}
          onClose={() => setEdited(null)}
          onDelete={() => {
            setDeleted(edited === "new" ? null : edited);
            setEdited(null);
          }}
        />
      )}
      <ConfirmationDialog
        open={deleted !== null}
        title={texts.supplements.deleteTitle}
        text={texts.supplements.deleteText}
        onClose={() => setDeleted(null)}
        onConfirm={async () => {
          if (deleted) {
            await database.supplements.delete(deleted.id);
            void updateReminders();
          }
        }}
      />
    </>
  );
}
