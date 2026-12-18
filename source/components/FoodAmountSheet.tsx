import StarBorderRoundedIcon from "@mui/icons-material/StarBorderRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import {
  Alert,
  Box,
  Button,
  Chip,
  Collapse,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type FormEvent } from "react";
import { mealNames } from "../data/categories";
import { database, meals, type DiaryEntry, type Food, type Meal, type Portion } from "../database/database";
import { setFavourite } from "../database/operations";
import { formatNumber, formatNutrient, numberToInput, parseNumber } from "../logic/format";
import { scaleNutrients } from "../logic/nutrients";
import { vibrate } from "../native/device";
import { texts } from "../translations/cs";
import { BottomSheet } from "./BottomSheet";
import { FoodAvatar } from "./FoodAvatar";
import { NumberField } from "./NumberField";
import { NutrientTable } from "./NutrientTable";

/** What the sheet needs to know; made from a food or from a diary entry. */
export interface AmountSubject {
  name: string;
  brand?: string;
  icon: string;
  unit: DiaryEntry["unit"];
  portions: Portion[];
  nutrients: Food["nutrients"];
  isEstimated?: boolean;
  /** Set when the star should be shown. */
  food?: Food;
}

export function subjectFromFood(food: Food): AmountSubject {
  return { ...food, food };
}

interface FoodAmountSheetProps {
  subject: AmountSubject;
  initialAmount: number;
  meal?: Meal;
  confirmLabel: string;
  onConfirm: (amount: number, meal: Meal) => void;
  onClose: () => void;
  onDelete?: () => void;
}

const maximumAmount = 10_000;

export function FoodAmountSheet({
  subject,
  initialAmount,
  meal,
  confirmLabel,
  onConfirm,
  onClose,
  onDelete,
}: FoodAmountSheetProps) {
  const [amountText, setAmountText] = useState(numberToInput(initialAmount));
  const [chosenMeal, setChosenMeal] = useState<Meal>(meal ?? "breakfast");
  const [isDetailed, setIsDetailed] = useState(false);
  const { food } = subject;
  const isFavourite = useLiveQuery(
    async () => (food ? (await database.foodUses.get(food.id))?.isFavourite === 1 : false),
    [food?.id],
  );
  const isServing = subject.unit === "serving";
  const amount = parseNumber(amountText) ?? 0;
  const isValid = amount > 0 && amount <= maximumAmount;
  const nutrients = scaleNutrients(subject.nutrients, isServing ? amount : amount / 100);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (isValid) {
      onConfirm(amount, chosenMeal);
    }
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <FoodAvatar icon={subject.icon} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontWeight: 700, lineHeight: 1.25 }}>{subject.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {[
                subject.brand,
                isServing
                  ? null
                  : `${formatNutrient("energy", subject.nutrients.energy ?? 0)} / 100 ${subject.unit}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Typography>
          </Box>
          {food && (
            <IconButton
              aria-label={isFavourite ? texts.addFood.removeFavourite : texts.addFood.addFavourite}
              aria-pressed={isFavourite ?? false}
              onClick={() => {
                vibrate();
                void setFavourite(food, !isFavourite);
              }}
              sx={{ color: isFavourite ? "warning.main" : "text.secondary" }}
            >
              {isFavourite ? <StarRoundedIcon className="animatePop" /> : <StarBorderRoundedIcon />}
            </IconButton>
          )}
        </Stack>
      }
      actions={
        <Stack direction="row" spacing={1}>
          {onDelete && (
            <Button color="error" size="large" onClick={onDelete}>
              {texts.common.delete}
            </Button>
          )}
          <Button
            type="submit"
            form="foodAmountForm"
            variant="contained"
            size="large"
            disabled={!isValid}
            sx={{ flex: 1 }}
          >
            {confirmLabel}
          </Button>
        </Stack>
      }
    >
      <form id="foodAmountForm" onSubmit={submit}>
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          <NumberField
            label={isServing ? texts.food.servings : texts.food.amount}
            value={amountText}
            onChange={setAmountText}
            unit={isServing ? undefined : subject.unit}
            margin="none"
            onFocus={(event) => event.target.select()}
          />
          {meal && (
            <TextField
              select
              label={texts.food.meal}
              value={chosenMeal}
              onChange={(event) => setChosenMeal(event.target.value as Meal)}
              margin="none"
            >
              {meals.map((key) => (
                <MenuItem key={key} value={key}>
                  {mealNames[key]}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Stack>
        {!isServing && (
          <Stack direction="row" useFlexGap spacing={1} sx={{ mt: 1.5, flexWrap: "wrap" }}>
            {[...subject.portions, { label: "", amount: 100 }].map((portion) => {
              const isChosen = Math.abs(amount - portion.amount) < 0.01;
              const sizeText = `${formatNumber(portion.amount, 1)} ${subject.unit}`;
              return (
                <Chip
                  key={`${portion.label}${portion.amount}`}
                  label={portion.label ? `${portion.label} (${sizeText})` : sizeText}
                  color={isChosen ? "primary" : "default"}
                  onClick={() => {
                    vibrate();
                    setAmountText(numberToInput(portion.amount));
                  }}
                />
              );
            })}
          </Stack>
        )}
      </form>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr 1fr 1fr",
          gap: 1,
          mt: 2.5,
          p: 1.5,
          borderRadius: 3,
          bgcolor: "action.hover",
        }}
        aria-live="polite"
      >
        {(
          [
            ["energy", "Energie", undefined],
            ["proteins", "Bílkoviny", "var(--color-proteins)"],
            ["carbohydrates", "Sacharidy", "var(--color-carbohydrates)"],
            ["fat", "Tuky", "var(--color-fat)"],
          ] as const
        ).map(([key, name, color]) => (
          <Box key={key} sx={{ textAlign: "center", minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700 }} noWrap>
              {formatNutrient(key, nutrients[key] ?? 0)}
            </Typography>
            <Stack direction="row" spacing={0.5} sx={{ justifyContent: "center", alignItems: "center" }}>
              {color && <Box sx={{ width: 8, height: 8, borderRadius: 4, bgcolor: color, flexShrink: 0 }} />}
              <Typography variant="caption" color="text.secondary" noWrap>
                {name}
              </Typography>
            </Stack>
          </Box>
        ))}
      </Box>

      {subject.isEstimated && (
        <Alert severity="info" variant="outlined" sx={{ mt: 1.5 }}>
          <strong>{texts.food.estimated}.</strong> {texts.food.estimatedHint}
        </Alert>
      )}

      <Button fullWidth onClick={() => setIsDetailed(!isDetailed)} sx={{ mt: 1 }} aria-expanded={isDetailed}>
        {isDetailed ? texts.food.hideDetails : texts.food.details}
      </Button>
      <Collapse in={isDetailed} unmountOnExit>
        <NutrientTable nutrients={nutrients} />
      </Collapse>
    </BottomSheet>
  );
}
