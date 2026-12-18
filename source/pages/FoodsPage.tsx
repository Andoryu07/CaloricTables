import AddRoundedIcon from "@mui/icons-material/AddRounded";
import {
  Button,
  Card,
  Chip,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { FoodAmountSheet, subjectFromFood } from "../components/FoodAmountSheet";
import { FoodAvatar } from "../components/FoodAvatar";
import { FoodList } from "../components/FoodPicker";
import { useMessage } from "../components/MessageContext";
import { mealForHour } from "../data/categories";
import { database, type Food } from "../database/database";
import { addFoodToDiary, findFood } from "../database/operations";
import { today } from "../logic/dates";
import { recipeTotal } from "../logic/diary";
import { countText, formatNutrient } from "../logic/format";
import { scaleNutrients } from "../logic/nutrients";
import { texts } from "../translations/cs";

const views = ["recipes", "own", "favourites"] as const;
type View = (typeof views)[number];

export function FoodsPage() {
  const navigate = useNavigate();
  const showMessage = useMessage();
  const [parameters, setParameters] = useSearchParams();
  const requestedView = parameters.get("view") as View;
  const view = views.includes(requestedView) ? requestedView : "recipes";
  const [chosen, setChosen] = useState<Food | null>(null);

  const recipes = useLiveQuery(() => database.recipes.toArray());
  const ownFoods = useLiveQuery(() => database.foods.where("source").equals("custom").toArray());
  const favourites = useLiveQuery(async () => {
    const uses = (await database.foodUses.toArray()).filter((use) => use.isFavourite);
    const foods = await Promise.all(uses.map((use) => findFood(use.foodId)));
    return foods.filter((food): food is Food => food !== undefined);
  });
  const byName = (first: { name: string }, second: { name: string }) =>
    first.name.localeCompare(second.name, "cs");

  return (
    <>
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        {views.map((key) => (
          <Chip
            key={key}
            label={texts.foods[key]}
            color={view === key ? "primary" : "default"}
            aria-pressed={view === key}
            onClick={() => setParameters({ view: key }, { replace: true })}
          />
        ))}
      </Stack>

      {view === "recipes" && (
        <>
          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={<AddRoundedIcon />}
            onClick={() => navigate("/recipes/new")}
            sx={{ mb: 2 }}
          >
            {texts.foods.newRecipe}
          </Button>
          {recipes?.length === 0 && <EmptyHint icon="🍲" text={texts.foods.recipesEmpty} />}
          {recipes && recipes.length > 0 && (
            <Card>
              <List disablePadding>
                {[...recipes].sort(byName).map((recipe, index) => {
                  const perServing = scaleNutrients(recipeTotal(recipe), 1 / Math.max(recipe.servings, 1));
                  return (
                    <ListItemButton
                      key={recipe.id}
                      divider={index < recipes.length - 1}
                      onClick={() => navigate(`/recipes/${recipe.id}`)}
                    >
                      <ListItemAvatar>
                        <FoodAvatar icon={recipe.icon} />
                      </ListItemAvatar>
                      <ListItemText
                        primary={recipe.name}
                        secondary={`${countText(recipe.servings, "porce", "porce", "porcí")} · ${countText(
                          recipe.ingredients.length,
                          "surovina",
                          "suroviny",
                          "surovin",
                        )}`}
                      />
                      <Stack sx={{ alignItems: "flex-end", flexShrink: 0, pl: 1 }}>
                        <Typography sx={{ fontWeight: 650 }}>
                          {formatNutrient("energy", perServing.energy ?? 0)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {texts.foods.perServing}
                        </Typography>
                      </Stack>
                    </ListItemButton>
                  );
                })}
              </List>
            </Card>
          )}
        </>
      )}

      {view === "own" && (
        <>
          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={<AddRoundedIcon />}
            onClick={() => navigate("/foods/new")}
            sx={{ mb: 2 }}
          >
            {texts.foods.newFood}
          </Button>
          {ownFoods?.length === 0 && <EmptyHint icon="🥫" text={texts.foods.ownEmpty} />}
          <FoodList
            foods={[...(ownFoods ?? [])].sort(byName)}
            onPick={(food) => navigate(`/foods/${encodeURIComponent(food.id)}`)}
          />
        </>
      )}

      {view === "favourites" && (
        <>
          {favourites?.length === 0 && <EmptyHint icon="⭐" text={texts.foods.favouritesEmpty} />}
          <FoodList foods={[...(favourites ?? [])].sort(byName)} onPick={setChosen} />
        </>
      )}

      {chosen && (
        <FoodAmountSheet
          subject={subjectFromFood(chosen)}
          initialAmount={chosen.portions[0]?.amount ?? 100}
          meal={mealForHour(new Date().getHours())}
          confirmLabel={texts.food.addToDiary}
          onClose={() => setChosen(null)}
          onConfirm={async (amount, meal) => {
            const food = chosen;
            setChosen(null);
            const id = await addFoodToDiary({ date: today(), meal, food, amount });
            showMessage({
              text: texts.addFood.added(food.name),
              onUndo: () => void database.entries.delete(id),
            });
          }}
        />
      )}
    </>
  );
}

export function EmptyHint({ icon, text }: { icon: string; text: string }) {
  return (
    <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", py: 4, px: 3 }}>
      <Typography sx={{ fontSize: 44, lineHeight: 1.2 }} aria-hidden="true">
        {icon}
      </Typography>
      <Typography color="text.secondary">{text}</Typography>
    </Stack>
  );
}
