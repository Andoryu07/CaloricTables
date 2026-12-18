// Builds source/data/foods.json from data/foods.txt and the USDA values in data/usda.json.
import { readFileSync, writeFileSync } from "node:fs";

const usda = JSON.parse(readFileSync("data/usda.json", "utf8"));
const keys = usda.keys;
const energyIndex = keys.indexOf("energy");
const waterIndex = keys.indexOf("water");

const foods = [];
const byName = new Map();

function componentValues(reference) {
  if (reference.startsWith("=")) {
    const food = byName.get(reference.slice(1).trim());
    if (!food) throw new Error(`Unknown food ${reference}`);
    return food.values;
  }
  const item = usda.foods[reference];
  if (!item) throw new Error(`Unknown USDA number ${reference}`);
  return item.values;
}

function recipeValues(text) {
  const [ingredientsText, weightText] = text.split(">");
  const weight = Number(weightText);
  const ingredients = ingredientsText.split(" + ").map((part) => {
    const separator = part.lastIndexOf(":");
    return { reference: part.slice(0, separator).trim(), grams: Number(part.slice(separator + 1)) };
  });
  const totalGrams = ingredients.reduce((sum, ingredient) => sum + ingredient.grams, 0);
  return keys.map((_, index) => {
    let total = 0;
    let knownGrams = 0;
    for (const { reference, grams } of ingredients) {
      const value = componentValues(reference)[index];
      if (value !== null) {
        total += (value * grams) / 100;
        knownGrams += grams;
      }
    }
    if (knownGrams < totalGrams * 0.6) return null;
    if (index === waterIndex) total = Math.max(0, total + weight - totalGrams);
    return (total * 100) / weight;
  });
}

function round(value) {
  return value === null ? null : Number(value.toPrecision(3));
}

function slug(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

let category = "";
for (const rawLine of readFileSync("data/foods.txt", "utf8").split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith("#")) continue;
  if (line.startsWith("[")) {
    category = line.slice(1, -1);
    continue;
  }
  const [name, source, icon, portionsText, wordsText = ""] = line.split("|").map((part) => part.trim());
  const [base, overridesText] = source.split("!");
  const isRecipe = base.includes(">");
  let values = isRecipe ? recipeValues(base) : [...componentValues(base.trim())];
  if (overridesText) {
    for (const pair of overridesText.split(",")) {
      const [key, value] = pair.split("=");
      const index = keys.indexOf(key);
      if (index < 0) throw new Error(`Unknown nutrient ${key} in ${name}`);
      values[index] = Number(value);
    }
  }
  const carbohydrates = values[keys.indexOf("carbohydrates")];
  const sugarsIndex = keys.indexOf("sugars");
  if (carbohydrates === 0) values[sugarsIndex] = 0;
  if (values[sugarsIndex] !== null) values[sugarsIndex] = Math.min(values[sugarsIndex], carbohydrates);
  values = values.map(round);
  const words = wordsText.split(/\s+/).filter(Boolean);
  const isLiquid = words[0] === "ml";
  const portions = portionsText.split(/,\s*/).map((portion) => {
    const separator = portion.lastIndexOf(" ");
    return { label: portion.slice(0, separator), amount: Number(portion.slice(separator + 1)) };
  });
  if (portions.some(({ label, amount }) => !label || !(amount > 0)))
    throw new Error(`Bad portion in ${name}`);
  const food = {
    id: slug(name),
    name,
    category,
    icon,
    unit: isLiquid ? "ml" : "g",
    portions,
    words: (isLiquid ? words.slice(1) : words).join(" "),
    estimated: isRecipe || Boolean(overridesText) || base.startsWith("="),
    values,
  };
  if (foods.some((other) => other.id === food.id)) throw new Error(`Duplicate food ${name}`);
  foods.push(food);
  byName.set(name, food);
}

for (const food of foods) {
  const value = (key) => food.values[keys.indexOf(key)] ?? 0;
  const computed =
    4 * value("proteins") +
    4 * value("carbohydrates") +
    9 * value("fat") +
    2 * value("fiber") +
    7 * value("alcohol");
  const energy = food.values[energyIndex];
  if (Math.abs(computed - energy) > Math.max(25, energy * 0.12)) {
    console.warn(`Check ${food.name}: ${energy} kcal, macronutrients give ${Math.round(computed)} kcal`);
  }
}

const lines = foods.map((food) => JSON.stringify(food));
writeFileSync(
  "source/data/foods.json",
  `{"keys":${JSON.stringify(keys)},\n"foods":[\n${lines.join(",\n")}\n]}\n`,
);
console.log(`${foods.length} foods`);
