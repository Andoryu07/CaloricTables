import { builtInFood, builtInFoods } from "../data/builtInFoods";
import { addDays, type DateText } from "../logic/dates";
import { foodFromRecipe } from "../logic/diary";
import type { Goals } from "../logic/goals";
import {
  database,
  defaultSettings,
  newId,
  type DiaryEntry,
  type Food,
  type Meal,
  type Preferences,
  type Settings,
  type Supplement,
} from "./database";

export async function readSettings(): Promise<Settings> {
  const stored = await database.settings.get("settings");
  return {
    ...defaultSettings,
    ...stored,
    reminders: { ...defaultSettings.reminders, ...stored?.reminders },
    preferences: { ...defaultSettings.preferences, ...stored?.preferences },
  };
}

export async function saveSettings(changes: Partial<Omit<Settings, "key">>) {
  await database.transaction("rw", database.settings, async () => {
    await database.settings.put({ ...(await readSettings()), ...changes });
  });
}

export async function savePreferences(changes: Partial<Preferences>) {
  await database.transaction("rw", database.settings, async () => {
    const settings = await readSettings();
    await database.settings.put({ ...settings, preferences: { ...settings.preferences, ...changes } });
  });
}

export async function saveGoals(goals: Goals, from: DateText) {
  await database.goals.put({ ...goals, from });
}

export async function findFood(id: string): Promise<Food | undefined> {
  if (id.startsWith("b:")) {
    return builtInFood(id);
  }
  if (id.startsWith("r:")) {
    const recipe = await database.recipes.get(id.slice(2));
    return recipe ? foodFromRecipe(recipe) : undefined;
  }
  return database.foods.get(id);
}

/** Everything that can be searched on the phone: built-in foods, own foods, recipes and saved products. */
export async function listLocalFoods(): Promise<Food[]> {
  const [foods, recipes] = await Promise.all([database.foods.toArray(), database.recipes.toArray()]);
  return [...recipes.map(foodFromRecipe), ...foods, ...builtInFoods];
}

export interface NewEntry {
  date: DateText;
  meal: Meal;
  food: Food;
  amount: number;
  isScanned?: boolean;
}

export async function addFoodToDiary({ date, meal, food, amount, isScanned }: NewEntry): Promise<string> {
  const id = newId();
  const now = Date.now();
  const entry: DiaryEntry = {
    id,
    date,
    meal,
    foodId: food.id,
    name: food.name,
    icon: food.icon,
    category: food.category,
    unit: food.unit,
    amount,
    nutrients: food.nutrients,
    createdAt: now,
    ...(food.brand ? { brand: food.brand } : {}),
    ...(isScanned ? { isScanned } : {}),
  };
  await database.transaction("rw", database.entries, database.foods, database.foodUses, async () => {
    await database.entries.add(entry);
    if (food.source === "openFoodFacts") {
      await database.foods.put(food);
    }
    const use = await database.foodUses.get(food.id);
    await database.foodUses.put({
      foodId: food.id,
      isFavourite: use?.isFavourite ?? 0,
      useCount: (use?.useCount ?? 0) + 1,
      lastUsedAt: now,
      lastAmount: amount,
    });
  });
  return id;
}

export async function addQuickEntry(
  entry: Pick<DiaryEntry, "date" | "meal" | "name" | "nutrients">,
): Promise<string> {
  const id = newId();
  await database.entries.add({
    ...entry,
    id,
    foodId: null,
    icon: "⚡",
    category: "other",
    unit: "serving",
    amount: 1,
    createdAt: Date.now(),
  });
  return id;
}

export async function setFavourite(food: Food, isFavourite: boolean) {
  await database.transaction("rw", database.foods, database.foodUses, async () => {
    if (food.source === "openFoodFacts") {
      await database.foods.put(food);
    }
    const use = await database.foodUses.get(food.id);
    await database.foodUses.put({
      foodId: food.id,
      useCount: use?.useCount ?? 0,
      lastUsedAt: use?.lastUsedAt ?? 0,
      lastAmount: use?.lastAmount ?? null,
      isFavourite: isFavourite ? 1 : 0,
    });
  });
}

export async function copyMeal(from: DateText, to: DateText, meal?: Meal): Promise<number> {
  return database.transaction("rw", database.entries, async () => {
    const source = (await database.entries.where("date").equals(from).sortBy("createdAt")).filter(
      (entry) => !meal || entry.meal === meal,
    );
    const now = Date.now();
    const copies = source.map((entry, index) => {
      const copy: DiaryEntry = { ...entry, id: newId(), date: to, createdAt: now + index };
      delete copy.isScanned;
      return copy;
    });
    await database.entries.bulkAdd(copies);
    return copies.length;
  });
}

export async function addWater(date: DateText, amount: number): Promise<string> {
  const id = newId();
  await database.water.add({ id, date, amount, createdAt: Date.now() });
  return id;
}

export async function removeLastWater(date: DateText) {
  const last = (await database.water.where("date").equals(date).sortBy("createdAt")).at(-1);
  if (last) {
    await database.water.delete(last.id);
  }
}

export function supplementRecordId(date: DateText, supplementId: string, time: string): string {
  return `${date}:${supplementId}:${time}`;
}

export async function toggleSupplement(
  date: DateText,
  supplement: Supplement,
  time: string,
): Promise<boolean> {
  const id = supplementRecordId(date, supplement.id, time);
  return database.transaction("rw", database.supplementRecords, async () => {
    if (await database.supplementRecords.get(id)) {
      await database.supplementRecords.delete(id);
      return false;
    }
    await database.supplementRecords.add({
      id,
      date,
      supplementId: supplement.id,
      time,
      name: supplement.name,
      nutrients: supplement.nutrients,
    });
    return true;
  });
}

/** Saves the weight; the newest one also becomes the weight in the profile. */
export async function saveWeight(date: DateText, weightKg: number) {
  await database.transaction("rw", database.weights, database.settings, async () => {
    await database.weights.put({ date, weightKg });
    const newest = await database.weights.orderBy("date").last();
    const settings = await readSettings();
    if (settings.profile && newest) {
      await database.settings.put({
        ...settings,
        profile: { ...settings.profile, weightKg: newest.weightKg },
      });
    }
  });
}

export function yesterdayOf(date: DateText): DateText {
  return addDays(date, -1);
}
