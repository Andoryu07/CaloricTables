import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  MenuItem,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { useBackHandler } from "../components/backHandler";
import { ConfirmationDialog } from "../components/ConfirmationDialog";
import { FoodAmountSheet, subjectFromFood } from "../components/FoodAmountSheet";
import { FoodAvatar } from "../components/FoodAvatar";
import { FoodPicker } from "../components/FoodPicker";
import { useMessage } from "../components/MessageContext";
import { NumberField } from "../components/NumberField";
import { NutrientTable } from "../components/NutrientTable";
import { PageLoading } from "../components/PageLoading";
import { SectionHeader } from "../components/SectionHeader";
import { mealForHour } from "../data/categories";
import { database, newId, type Food, type Recipe, type RecipeIngredient } from "../database/database";
import { addFoodToDiary } from "../database/operations";
import { today } from "../logic/dates";
import { foodFromRecipe, recipeTotal } from "../logic/diary";
import { formatNumber, formatNutrient, numberToInput, parseNumber } from "../logic/format";
import { scaleNutrients } from "../logic/nutrients";
import { texts } from "../translations/cs";

const icons = [
  "🍲",
  "🥘",
  "🍝",
  "🍛",
  "🥗",
  "🍜",
  "🍕",
  "🌮",
  "🥪",
  "🍳",
  "🥞",
  "🍰",
  "🍪",
  "🥣",
  "🥤",
  "🍗",
  "🐟",
  "🥦",
];

export function RecipeEditorPage() {
  const { recipeId } = useParams();
  const location = useLocation();
  const prefill = location.state as { ingredients?: RecipeIngredient[] } | null;
  const stored = useLiveQuery(
    async () => (recipeId ? ((await database.recipes.get(recipeId)) ?? null) : null),
    [recipeId],
  );
  if (stored === undefined) {
    return <PageLoading />;
  }
  return <RecipeEditor key={recipeId ?? "new"} original={stored} ingredients={prefill?.ingredients ?? []} />;
}

interface RecipeEditorProps {
  original: Recipe | null;
  ingredients: RecipeIngredient[];
}

function RecipeEditor({ original, ingredients: initialIngredients }: RecipeEditorProps) {
  const navigate = useNavigate();
  const showMessage = useMessage();
  const [name, setName] = useState(original?.name ?? "");
  const [icon, setIcon] = useState(original?.icon ?? icons[0]);
  const [servingsText, setServingsText] = useState(
    numberToInput(original?.servings ?? (initialIngredients.length ? 1 : 4)),
  );
  const [weightText, setWeightText] = useState(numberToInput(original?.cookedWeight));
  const [note, setNote] = useState(original?.note ?? "");
  const [ingredients, setIngredients] = useState(original?.ingredients ?? initialIngredients);
  const [isPicking, setIsPicking] = useState(false);
  const [edited, setEdited] = useState<{ food: Food; amount: number; index: number | null } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  useBackHandler(isPicking, () => setIsPicking(false));

  const servings = parseNumber(servingsText) ?? 0;
  const cookedWeight = parseNumber(weightText);
  const isWeightValid = weightText.trim() === "" || (cookedWeight !== null && cookedWeight > 0);
  const isValid = name.trim() !== "" && ingredients.length > 0 && servings > 0 && isWeightValid;
  const perServing = scaleNutrients(recipeTotal({ ingredients }), 1 / Math.max(servings, 1));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!isValid) {
      return;
    }
    await database.recipes.put({
      id: original?.id ?? newId(),
      name: name.trim(),
      icon,
      servings,
      cookedWeight,
      ingredients,
      note: note.trim(),
      updatedAt: Date.now(),
    });
    showMessage(texts.recipe.saved);
    navigate(-1);
  }

  function saveIngredient(amount: number) {
    if (!edited) {
      return;
    }
    const { index, food } = edited;
    setIngredients(
      index === null
        ? [...ingredients, { food, amount }]
        : ingredients.map((ingredient, position) => (position === index ? { food, amount } : ingredient)),
    );
    setEdited(null);
    setIsPicking(false);
  }

  return (
    <>
      <form onSubmit={(event) => void save(event)}>
        <Stack direction="row" spacing={1}>
          <TextField
            select
            label={texts.recipe.icon}
            value={icon}
            onChange={(event) => setIcon(event.target.value)}
            sx={{ width: 96 }}
          >
            {icons.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label={texts.recipe.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            required
          />
        </Stack>
        <Stack direction="row" spacing={1}>
          <NumberField
            label={texts.recipe.servings}
            value={servingsText}
            onChange={setServingsText}
            required
          />
          <NumberField
            label={texts.recipe.cookedWeight}
            value={weightText}
            onChange={setWeightText}
            isInteger
          />
        </Stack>
        <Typography variant="caption" color="text.secondary">
          {texts.recipe.cookedWeightHint}
        </Typography>

        <SectionHeader title={texts.recipe.ingredients} />
        <Card>
          {ingredients.length === 0 ? (
            <CardContent>
              <Typography color="text.secondary">{texts.recipe.noIngredients}</Typography>
            </CardContent>
          ) : (
            <List disablePadding>
              {ingredients.map(({ food, amount }, index) => (
                <ListItem
                  key={`${food.id}${index}`}
                  disablePadding
                  divider={index < ingredients.length - 1}
                  secondaryAction={
                    <IconButton
                      edge="end"
                      aria-label={texts.recipe.removeIngredient(food.name)}
                      onClick={() => setIngredients(ingredients.filter((_, position) => position !== index))}
                    >
                      <DeleteOutlineRoundedIcon />
                    </IconButton>
                  }
                >
                  <ListItemButton onClick={() => setEdited({ food, amount, index })}>
                    <ListItemAvatar>
                      <FoodAvatar icon={food.icon} />
                    </ListItemAvatar>
                    <ListItemText
                      primary={food.name}
                      secondary={`${formatNumber(amount, 1)} ${food.unit} · ${formatNutrient(
                        "energy",
                        ((food.nutrients.energy ?? 0) * amount) / 100,
                      )}`}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}
        </Card>
        <Button
          variant="outlined"
          fullWidth
          startIcon={<AddRoundedIcon />}
          onClick={() => setIsPicking(true)}
          sx={{ mt: 1.5 }}
        >
          {texts.recipe.addIngredient}
        </Button>

        {ingredients.length > 0 && servings > 0 && (
          <>
            <SectionHeader title={texts.recipe.perServing} />
            <Card>
              <CardContent sx={{ pt: 0 }}>
                <NutrientTable nutrients={perServing} />
              </CardContent>
            </Card>
          </>
        )}

        <TextField
          label={texts.recipe.note}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          multiline
          minRows={3}
          slotProps={{ htmlInput: { maxLength: 4000 } }}
          sx={{ mt: 3 }}
        />
        {!isValid && (
          <Typography variant="body2" color="text.secondary">
            {texts.recipe.required}
          </Typography>
        )}
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          {original && (
            <Button variant="outlined" size="large" onClick={() => setIsLogging(true)} sx={{ flex: 1 }}>
              {texts.food.addToDiary}
            </Button>
          )}
          <Button type="submit" variant="contained" size="large" disabled={!isValid} sx={{ flex: 1 }}>
            {texts.common.save}
          </Button>
        </Stack>
        {original && (
          <Button color="error" fullWidth onClick={() => setIsDeleting(true)} sx={{ mt: 1 }}>
            {texts.common.delete}
          </Button>
        )}
      </form>
      {/* Outside the form, because submitting a sheet would also submit the recipe. */}
      <Dialog fullScreen open={isPicking} onClose={() => setIsPicking(false)}>
        <Toolbar sx={{ pt: "var(--safe-area-top)", px: 1, flexShrink: 0 }}>
          <IconButton aria-label={texts.common.close} onClick={() => setIsPicking(false)}>
            <CloseRoundedIcon />
          </IconButton>
          <Typography variant="h6" component="h2" sx={{ ml: 0.5 }}>
            {texts.recipe.addIngredient}
          </Typography>
        </Toolbar>
        <Box sx={{ px: 2, pt: 1, pb: "calc(24px + var(--safe-area-bottom))", overflowY: "auto" }}>
          <FoodPicker
            canCreateFoods={false}
            hiddenFoodId={original ? `r:${original.id}` : undefined}
            onPick={(food) => setEdited({ food, amount: food.portions[0]?.amount ?? 100, index: null })}
          />
        </Box>
      </Dialog>
      {edited && (
        <FoodAmountSheet
          key={`${edited.food.id}${edited.index}`}
          subject={{ ...subjectFromFood(edited.food), food: undefined }}
          initialAmount={edited.amount}
          confirmLabel={edited.index === null ? texts.common.add : texts.common.save}
          onClose={() => setEdited(null)}
          onConfirm={saveIngredient}
        />
      )}
      {isLogging && original && (
        <FoodAmountSheet
          subject={subjectFromFood(foodFromRecipe(original))}
          initialAmount={foodFromRecipe(original).portions[0].amount}
          meal={mealForHour(new Date().getHours())}
          confirmLabel={texts.food.addToDiary}
          onClose={() => setIsLogging(false)}
          onConfirm={async (amount, meal) => {
            setIsLogging(false);
            const id = await addFoodToDiary({ date: today(), meal, food: foodFromRecipe(original), amount });
            showMessage({
              text: texts.addFood.added(original.name),
              onUndo: () => void database.entries.delete(id),
            });
          }}
        />
      )}
      <ConfirmationDialog
        open={isDeleting}
        title={texts.recipe.deleteTitle}
        text={texts.recipe.deleteText}
        onClose={() => setIsDeleting(false)}
        onConfirm={() => {
          if (original) {
            void database.transaction("rw", database.recipes, database.foodUses, async () => {
              await database.recipes.delete(original.id);
              await database.foodUses.delete(`r:${original.id}`);
            });
          }
          navigate(-1);
        }}
      />
    </>
  );
}
