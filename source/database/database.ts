import Dexie, { type EntityTable } from "dexie";
import type { DateText } from "../logic/dates";
import type { Goals, Profile } from "../logic/goals";
import type { Nutrients } from "../logic/nutrients";

export const foodCategories = [
  "fruit",
  "vegetables",
  "meatAndSausages",
  "fish",
  "dairy",
  "bakery",
  "dryGoods",
  "spices",
  "sweets",
  "beverages",
  "dishes",
  "other",
] as const;

export type FoodCategory = (typeof foodCategories)[number];
export type FoodUnit = "g" | "ml";
export type FoodSource = "builtIn" | "custom" | "recipe" | "openFoodFacts";

export interface Portion {
  label: string;
  amount: number;
}

export interface Food {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  category: FoodCategory;
  icon: string;
  unit: FoodUnit;
  portions: Portion[];
  /** Values in 100 g or 100 ml. */
  nutrients: Nutrients;
  source: FoodSource;
  isEstimated?: boolean;
  searchWords?: string;
  updatedAt?: number;
}

export const meals = [
  "breakfast",
  "morningSnack",
  "lunch",
  "afternoonSnack",
  "dinner",
  "secondDinner",
] as const;
export type Meal = (typeof meals)[number];

export interface DiaryEntry {
  id: string;
  date: DateText;
  meal: Meal;
  foodId: string | null;
  name: string;
  brand?: string;
  icon: string;
  category: FoodCategory;
  unit: FoodUnit | "serving";
  amount: number;
  /** Values in 100 g or ml, or in one serving of a quick entry. A copy, so later food edits keep history. */
  nutrients: Nutrients;
  isScanned?: boolean;
  createdAt: number;
}

export interface WaterEntry {
  id: string;
  date: DateText;
  amount: number;
  createdAt: number;
}

export interface ActivityEntry {
  id: string;
  date: DateText;
  name: string;
  icon: string;
  minutes: number;
  energy: number;
  createdAt: number;
}

export interface WeightEntry {
  date: DateText;
  weightKg: number;
}

export interface RecipeIngredient {
  food: Food;
  amount: number;
}

export interface Recipe {
  id: string;
  name: string;
  icon: string;
  servings: number;
  /** Weight of the finished dish; null means the sum of ingredients. */
  cookedWeight: number | null;
  ingredients: RecipeIngredient[];
  note: string;
  updatedAt: number;
}

export interface Supplement {
  id: string;
  name: string;
  icon: string;
  dose: string;
  /** Times of the day in the HH:MM format; one dose for each. */
  times: string[];
  nutrients: Nutrients;
  isActive: boolean;
  createdAt: number;
}

export interface SupplementRecord {
  id: string;
  date: DateText;
  supplementId: string;
  time: string;
  name: string;
  nutrients: Nutrients;
}

export interface GoalsRecord extends Goals {
  /** The goals apply from this day until the next record. */
  from: DateText;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: number;
}

export interface FoodUse {
  foodId: string;
  isFavourite: 0 | 1;
  useCount: number;
  lastUsedAt: number;
  lastAmount: number | null;
}

export interface Reminders {
  isMealsEnabled: boolean;
  breakfastTime: string;
  lunchTime: string;
  dinnerTime: string;
  isWaterEnabled: boolean;
  waterFrom: string;
  waterTo: string;
  waterEveryHours: number;
  isSupplementsEnabled: boolean;
  isStreakEnabled: boolean;
  streakTime: string;
}

export interface Preferences {
  isVibrationEnabled: boolean;
  countActivity: boolean;
  countDrinks: boolean;
  waterPortions: number[];
  visibleMeals: Meal[];
}

export interface Settings {
  key: "settings";
  profile: Profile | null;
  reminders: Reminders;
  preferences: Preferences;
}

export const defaultReminders: Reminders = {
  isMealsEnabled: false,
  breakfastTime: "08:00",
  lunchTime: "12:30",
  dinnerTime: "19:00",
  isWaterEnabled: false,
  waterFrom: "09:00",
  waterTo: "20:00",
  waterEveryHours: 2,
  isSupplementsEnabled: false,
  isStreakEnabled: false,
  streakTime: "20:30",
};

export const defaultPreferences: Preferences = {
  isVibrationEnabled: true,
  countActivity: true,
  countDrinks: true,
  waterPortions: [200, 300, 500],
  visibleMeals: [...meals],
};

export const defaultSettings: Settings = {
  key: "settings",
  profile: null,
  reminders: defaultReminders,
  preferences: defaultPreferences,
};

class CalorieDatabase extends Dexie {
  foods!: EntityTable<Food, "id">;
  entries!: EntityTable<DiaryEntry, "id">;
  water!: EntityTable<WaterEntry, "id">;
  activities!: EntityTable<ActivityEntry, "id">;
  weights!: EntityTable<WeightEntry, "date">;
  recipes!: EntityTable<Recipe, "id">;
  supplements!: EntityTable<Supplement, "id">;
  supplementRecords!: EntityTable<SupplementRecord, "id">;
  goals!: EntityTable<GoalsRecord, "from">;
  achievements!: EntityTable<UnlockedAchievement, "id">;
  foodUses!: EntityTable<FoodUse, "foodId">;
  settings!: EntityTable<Settings, "key">;

  constructor() {
    super("kalornik");
    this.version(1).stores({
      foods: "id, barcode, source",
      entries: "id, date, [date+meal]",
      water: "id, date",
      activities: "id, date",
      weights: "date",
      recipes: "id",
      supplements: "id",
      supplementRecords: "id, date",
      goals: "from",
      achievements: "id",
      foodUses: "foodId, lastUsedAt",
      settings: "key",
    });
  }
}

export const database = new CalorieDatabase();

export function newId(): string {
  return crypto.randomUUID();
}
