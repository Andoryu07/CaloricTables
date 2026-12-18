import AddRoundedIcon from "@mui/icons-material/AddRounded";
import UndoRoundedIcon from "@mui/icons-material/UndoRounded";
import { Box, Button, Card, CardContent, IconButton, Stack, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { addWater, removeLastWater } from "../database/operations";
import type { Day } from "../database/hooks";
import type { DateText } from "../logic/dates";
import { formatWater, parseNumber } from "../logic/format";
import { vibrate } from "../native/device";
import { texts } from "../translations/cs";
import { BottomSheet } from "./BottomSheet";
import { useMessage } from "./MessageContext";
import { Meter } from "./Meter";
import { NumberField } from "./NumberField";

const maximumDrink = 5000;

export function WaterCard({ date, day }: { date: DateText; day: Day }) {
  const showMessage = useMessage();
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const { drunkWater, waterFromDrinks } = day.summary;
  const goal = day.goals.water;

  function drink(amount: number) {
    const reachesGoal = drunkWater < goal && drunkWater + amount >= goal;
    vibrate(reachesGoal ? "success" : "light");
    if (reachesGoal) {
      showMessage(texts.water.goalReached);
    }
    void addWater(date, amount);
  }

  return (
    <Card sx={{ mt: 2 }}>
      <CardContent sx={{ "&:last-child": { pb: 2 } }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography sx={{ fontSize: 26, lineHeight: 1 }} aria-hidden="true">
            💧
          </Typography>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 650 }}>{texts.water.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {formatWater(drunkWater)} / {formatWater(goal)}
              {drunkWater >= goal ? ` · ${texts.water.done}` : ""}
            </Typography>
          </Box>
          {day.water.length > 0 && (
            <IconButton aria-label={texts.water.remove} onClick={() => void removeLastWater(date)}>
              <UndoRoundedIcon />
            </IconButton>
          )}
        </Stack>
        <Box sx={{ my: 1.5 }}>
          <Meter share={drunkWater / goal} color="var(--color-water)" height={12} label={texts.water.title} />
        </Box>
        <Stack direction="row" spacing={1}>
          {day.settings.preferences.waterPortions.map((portion, index) => (
            <Button
              key={index}
              variant="outlined"
              aria-label={texts.water.add(formatWater(portion))}
              onClick={() => drink(portion)}
              sx={{ flex: 1, px: 0.5, minWidth: 0 }}
            >
              +{formatWater(portion)}
            </Button>
          ))}
          <Button
            variant="outlined"
            aria-label={texts.water.custom}
            onClick={() => setIsCustomOpen(true)}
            sx={{ minWidth: 48, px: 0 }}
          >
            <AddRoundedIcon />
          </Button>
        </Stack>
        {waterFromDrinks > 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
            {texts.water.fromDrinks(formatWater(waterFromDrinks))}
          </Typography>
        )}
      </CardContent>
      {isCustomOpen && (
        <CustomWaterSheet
          onClose={() => setIsCustomOpen(false)}
          onSave={(amount) => {
            setIsCustomOpen(false);
            drink(amount);
          }}
        />
      )}
    </Card>
  );
}

function CustomWaterSheet({ onSave, onClose }: { onSave: (amount: number) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const amount = parseNumber(text) ?? 0;
  const isValid = amount > 0 && amount <= maximumDrink;
  function submit(event: FormEvent) {
    event.preventDefault();
    if (isValid) {
      onSave(Math.round(amount));
    }
  }
  return (
    <BottomSheet open onClose={onClose} title={texts.water.custom}>
      <form onSubmit={submit}>
        <NumberField label={texts.water.amount} value={text} onChange={setText} isInteger autoFocus />
        <Button type="submit" variant="contained" size="large" fullWidth disabled={!isValid} sx={{ mt: 1 }}>
          {texts.common.add}
        </Button>
      </form>
    </BottomSheet>
  );
}
