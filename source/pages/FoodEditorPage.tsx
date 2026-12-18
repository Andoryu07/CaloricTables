import {
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { ConfirmationDialog } from "../components/ConfirmationDialog";
import { rememberCreatedFood } from "../components/createdFood";
import { useMessage } from "../components/MessageContext";
import { NumberField } from "../components/NumberField";
import { PageLoading } from "../components/PageLoading";
import { categoryEmoji, categoryNames } from "../data/categories";
import {
  database,
  foodCategories,
  newId,
  type Food,
  type FoodCategory,
  type FoodUnit,
} from "../database/database";
import { numberToInput, parseNumber } from "../logic/format";
import {
  nutrientByKey,
  nutrientDefinitions,
  nutrientKeys,
  type NutrientKey,
  type Nutrients,
} from "../logic/nutrients";
import { texts } from "../translations/cs";

const labelKeys: NutrientKey[] = [
  "energy",
  "fat",
  "saturatedFat",
  "carbohydrates",
  "sugars",
  "fiber",
  "proteins",
  "salt",
];
const otherKeys = nutrientDefinitions
  .map((definition) => definition.key)
  .filter((key) => !labelKeys.includes(key) && key !== "water");

export function FoodEditorPage() {
  const { foodId } = useParams();
  const location = useLocation();
  const prefill = location.state as { barcode?: string; food?: Food | null } | null;
  const stored = useLiveQuery(
    async () => (foodId ? ((await database.foods.get(foodId)) ?? null) : null),
    [foodId],
  );
  if (stored === undefined) {
    return <PageLoading />;
  }
  return (
    <FoodEditor
      key={foodId ?? "new"}
      original={stored}
      initial={stored ?? prefill?.food ?? null}
      barcode={stored?.barcode ?? prefill?.barcode ?? ""}
    />
  );
}

interface FoodEditorProps {
  original: Food | null;
  initial: Food | null;
  barcode: string;
}

function FoodEditor({ original, initial, barcode: initialBarcode }: FoodEditorProps) {
  const navigate = useNavigate();
  const showMessage = useMessage();
  const [name, setName] = useState(initial?.name ?? "");
  const [brand, setBrand] = useState(initial?.brand ?? "");
  const [barcode, setBarcode] = useState(initialBarcode);
  const [category, setCategory] = useState<FoodCategory>(initial?.category ?? "other");
  const [unit, setUnit] = useState<FoodUnit>(initial?.unit ?? "g");
  const [portionLabel, setPortionLabel] = useState(initial?.portions[0]?.label ?? "");
  const [portionAmount, setPortionAmount] = useState(numberToInput(initial?.portions[0]?.amount));
  const [values, setValues] = useState<Partial<Record<NutrientKey, string>>>(() =>
    Object.fromEntries(nutrientKeys.map((key) => [key, numberToInput(initial?.nutrients[key])])),
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const areNumbersValid = [...labelKeys, ...otherKeys].every(
    (key) => !values[key] || parseNumber(values[key]) !== null,
  );
  const isValid = name.trim() !== "" && parseNumber(values.energy ?? "") !== null && areNumbersValid;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!isValid) {
      return;
    }
    const nutrients: Nutrients = {};
    for (const key of [...labelKeys, ...otherKeys]) {
      const value = parseNumber(values[key] ?? "");
      if (value !== null) {
        nutrients[key] = value;
      }
    }
    const amount = parseNumber(portionAmount);
    const portion = amount ? { label: portionLabel.trim() || "porce", amount } : null;
    const food: Food = {
      id: original?.id ?? `c:${newId()}`,
      name: name.trim(),
      ...(brand.trim() ? { brand: brand.trim() } : {}),
      ...(barcode ? { barcode } : {}),
      category,
      icon: original && original.category === category ? original.icon : categoryEmoji[category],
      unit,
      portions: [...(portion ? [portion] : []), ...(initial?.portions.slice(1) ?? [])],
      nutrients,
      source: "custom",
      updatedAt: Date.now(),
    };
    await database.foods.put(food);
    if (!original) {
      rememberCreatedFood(food);
    }
    showMessage(texts.foodEditor.saved);
    navigate(-1);
  }

  const nutrientField = (key: NutrientKey) => (
    <NumberField
      key={key}
      label={nutrientByKey[key].name}
      unit={nutrientByKey[key].unit}
      value={values[key] ?? ""}
      onChange={(value) => setValues({ ...values, [key]: value })}
      margin="dense"
      required={key === "energy"}
    />
  );

  return (
    <form onSubmit={(event) => void save(event)}>
      <TextField
        label={texts.foodEditor.name}
        value={name}
        onChange={(event) => setName(event.target.value)}
        slotProps={{ htmlInput: { maxLength: 120 } }}
        required
      />
      <Stack direction="row" spacing={1}>
        <TextField
          label={texts.foodEditor.brand}
          value={brand}
          onChange={(event) => setBrand(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 60 } }}
        />
        <TextField
          label={texts.foodEditor.barcode}
          value={barcode}
          onChange={(event) => setBarcode(event.target.value.replace(/\D/g, ""))}
          slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 14 } }}
        />
      </Stack>
      <Stack direction="row" spacing={1}>
        <TextField
          select
          label={texts.foodEditor.category}
          value={category}
          onChange={(event) => setCategory(event.target.value as FoodCategory)}
        >
          {foodCategories.map((key) => (
            <MenuItem key={key} value={key}>
              {categoryEmoji[key]} {categoryNames[key]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label={texts.foodEditor.unit}
          value={unit}
          onChange={(event) => setUnit(event.target.value as FoodUnit)}
          sx={{ maxWidth: 140 }}
        >
          <MenuItem value="g">100 g</MenuItem>
          <MenuItem value="ml">100 ml</MenuItem>
        </TextField>
      </Stack>
      <Stack direction="row" spacing={1}>
        <TextField
          label={texts.foodEditor.portionLabel}
          value={portionLabel}
          onChange={(event) => setPortionLabel(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 30 } }}
        />
        <NumberField
          label={texts.foodEditor.portionAmount(unit)}
          value={portionAmount}
          onChange={setPortionAmount}
        />
      </Stack>
      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography sx={{ fontWeight: 650 }}>{texts.foodEditor.main}</Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 1 }}>
            {labelKeys.map(nutrientField)}
          </Box>
          <Button
            fullWidth
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            sx={{ mt: 1 }}
          >
            {texts.foodEditor.other}
          </Button>
          <Collapse in={isExpanded} unmountOnExit>
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 1 }}>
              {otherKeys.map(nutrientField)}
            </Box>
          </Collapse>
        </CardContent>
      </Card>
      {!isValid && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          {texts.foodEditor.required}
        </Typography>
      )}
      <Button type="submit" variant="contained" size="large" fullWidth disabled={!isValid} sx={{ mt: 2 }}>
        {texts.common.save}
      </Button>
      {original && (
        <Button color="error" fullWidth onClick={() => setIsDeleting(true)} sx={{ mt: 1 }}>
          {texts.common.delete}
        </Button>
      )}
      <ConfirmationDialog
        open={isDeleting}
        title={texts.foodEditor.deleteTitle}
        text={texts.foodEditor.deleteText}
        onClose={() => setIsDeleting(false)}
        onConfirm={() => {
          if (original) {
            void database.transaction("rw", database.foods, database.foodUses, async () => {
              await database.foods.delete(original.id);
              await database.foodUses.delete(original.id);
            });
          }
          navigate(-1);
        }}
      />
    </form>
  );
}
