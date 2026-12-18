import type { FoodCategory, Meal } from "../database/database";

export const categoryEmoji: Record<FoodCategory, string> = {
  fruit: "🍎",
  vegetables: "🥕",
  meatAndSausages: "🥩",
  fish: "🐟",
  dairy: "🥛",
  bakery: "🍞",
  dryGoods: "🍝",
  spices: "🧂",
  sweets: "🍫",
  beverages: "🥤",
  dishes: "🍽️",
  other: "🍴",
};

export const categoryNames: Record<FoodCategory, string> = {
  fruit: "Ovoce",
  vegetables: "Zelenina",
  meatAndSausages: "Maso a uzeniny",
  fish: "Ryby",
  dairy: "Mléčné výrobky a vejce",
  bakery: "Pečivo",
  dryGoods: "Přílohy, luštěniny, ořechy",
  spices: "Tuky, omáčky, koření",
  sweets: "Sladkosti a snacky",
  beverages: "Nápoje",
  dishes: "Hotová jídla",
  other: "Ostatní",
};

export const mealNames: Record<Meal, string> = {
  breakfast: "Snídaně",
  morningSnack: "Dopolední svačina",
  lunch: "Oběd",
  afternoonSnack: "Odpolední svačina",
  dinner: "Večeře",
  secondDinner: "Druhá večeře",
};

export const mealEmoji: Record<Meal, string> = {
  breakfast: "🌅",
  morningSnack: "🍏",
  lunch: "🍲",
  afternoonSnack: "🥨",
  dinner: "🌙",
  secondDinner: "🥛",
};

export function mealForHour(hour: number): Meal {
  if (hour < 4) {
    return "secondDinner";
  }
  if (hour < 9) {
    return "breakfast";
  }
  if (hour < 11) {
    return "morningSnack";
  }
  if (hour < 14) {
    return "lunch";
  }
  if (hour < 17) {
    return "afternoonSnack";
  }
  return hour < 21 ? "dinner" : "secondDinner";
}
