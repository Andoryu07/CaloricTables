import type { Food, FoodCategory, FoodUnit, Portion } from "../database/database";
import type { NutrientKey, Nutrients } from "../logic/nutrients";
import data from "./foods.json";

interface StoredFood {
  id: string;
  name: string;
  category: string;
  icon: string;
  unit: string;
  portions: Portion[];
  words: string;
  estimated: boolean;
  values: (number | null)[];
}

const keys = data.keys as NutrientKey[];

function nutrientsOf(values: (number | null)[]): Nutrients {
  const nutrients: Nutrients = {};
  values.forEach((value, index) => {
    if (value !== null) {
      nutrients[keys[index]] = value;
    }
  });
  return nutrients;
}

export const builtInFoods: Food[] = (data.foods as StoredFood[]).map((food) => ({
  id: `b:${food.id}`,
  name: food.name,
  category: food.category as FoodCategory,
  icon: food.icon,
  unit: food.unit as FoodUnit,
  portions: food.portions,
  nutrients: nutrientsOf(food.values),
  source: "builtIn",
  isEstimated: food.estimated,
  searchWords: food.words,
}));

const byId = new Map(builtInFoods.map((food) => [food.id, food]));

export function builtInFood(id: string): Food | undefined {
  return byId.get(id);
}
