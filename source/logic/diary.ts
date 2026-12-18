import type {
  ActivityEntry,
  DiaryEntry,
  Food,
  Preferences,
  Recipe,
  SupplementRecord,
  WaterEntry,
} from "../database/database";
import type { DateText } from "./dates";
import type { Goals } from "./goals";
import { scaleNutrients, sumNutrients, type NutrientKey, type Nutrients } from "./nutrients";

export function entryNutrients(entry: Pick<DiaryEntry, "nutrients" | "amount" | "unit">): Nutrients {
  return scaleNutrients(entry.nutrients, entry.unit === "serving" ? entry.amount : entry.amount / 100);
}

export interface DayData {
  entries: DiaryEntry[];
  water: WaterEntry[];
  activities: ActivityEntry[];
  supplementRecords: SupplementRecord[];
}

export interface DaySummary {
  nutrients: Nutrients;
  /** Share of foods (by energy) whose value of a nutrient is known, 0 to 1. */
  coverage: Partial<Record<NutrientKey, number>>;
  burnedEnergy: number;
  /** Energy goal with activity added when the user wants it. */
  energyGoal: number;
  drunkWater: number;
  waterFromDrinks: number;
}

const strongDrinkAlcohol = 1;

export function countsAsDrink(entry: DiaryEntry): boolean {
  return (
    entry.category === "beverages" &&
    entry.unit === "ml" &&
    (entry.nutrients.alcohol ?? 0) <= strongDrinkAlcohol
  );
}

export function summarizeDay(data: DayData, goals: Goals, preferences: Preferences): DaySummary {
  const parts = data.entries.map(entryNutrients);
  const nutrients = sumNutrients([...parts, ...data.supplementRecords.map((record) => record.nutrients)]);
  const weights = parts.map((part) => Math.max(part.energy ?? 0, 1));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const coverage: Partial<Record<NutrientKey, number>> = {};
  if (totalWeight > 0) {
    parts.forEach((part, index) => {
      for (const key of Object.keys(part) as NutrientKey[]) {
        coverage[key] = (coverage[key] ?? 0) + weights[index] / totalWeight;
      }
    });
  }
  const burnedEnergy = data.activities.reduce((sum, activity) => sum + activity.energy, 0);
  const waterFromDrinks = preferences.countDrinks
    ? data.entries.filter(countsAsDrink).reduce((sum, entry) => sum + entry.amount, 0)
    : 0;
  return {
    nutrients,
    coverage,
    burnedEnergy,
    energyGoal: goals.energy + (preferences.countActivity ? burnedEnergy : 0),
    drunkWater: data.water.reduce((sum, entry) => sum + entry.amount, 0) + waterFromDrinks,
    waterFromDrinks,
  };
}

export function groupByDate<Item extends { date: DateText }>(items: Item[]): Map<DateText, Item[]> {
  const groups = new Map<DateText, Item[]>();
  for (const item of items) {
    const group = groups.get(item.date);
    if (group) {
      group.push(item);
    } else {
      groups.set(item.date, [item]);
    }
  }
  return groups;
}

export function recipeWeight(recipe: Pick<Recipe, "ingredients" | "cookedWeight">): number {
  return (
    recipe.cookedWeight ?? recipe.ingredients.reduce((sum, ingredient) => sum + ingredient.amount, 0)
  );
}

export function recipeTotal(recipe: Pick<Recipe, "ingredients">): Nutrients {
  const total = sumNutrients(
    recipe.ingredients.map(({ food, amount }) => scaleNutrients(food.nutrients, amount / 100)),
  );
  // Water evaporates while cooking, so the sum of ingredients would be misleading.
  delete total.water;
  return total;
}

export function foodFromRecipe(recipe: Recipe): Food {
  const weight = Math.max(recipeWeight(recipe), 1);
  return {
    id: `r:${recipe.id}`,
    name: recipe.name,
    category: "dishes",
    icon: recipe.icon,
    unit: "g",
    portions: [{ label: "porce", amount: Math.round(weight / Math.max(recipe.servings, 1)) }],
    nutrients: scaleNutrients(recipeTotal(recipe), 100 / weight),
    source: "recipe",
    updatedAt: recipe.updatedAt,
  };
}
