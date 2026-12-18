export const nutrientKeys = [
  "energy",
  "proteins",
  "carbohydrates",
  "sugars",
  "fiber",
  "fat",
  "saturatedFat",
  "monounsaturatedFat",
  "polyunsaturatedFat",
  "transFat",
  "omega3",
  "cholesterol",
  "salt",
  "water",
  "alcohol",
  "caffeine",
  "vitaminA",
  "vitaminD",
  "vitaminE",
  "vitaminK",
  "vitaminC",
  "vitaminB1",
  "vitaminB2",
  "vitaminB3",
  "vitaminB5",
  "vitaminB6",
  "vitaminB7",
  "vitaminB9",
  "vitaminB12",
  "choline",
  "calcium",
  "iron",
  "magnesium",
  "phosphorus",
  "potassium",
  "zinc",
  "copper",
  "manganese",
  "selenium",
  "iodine",
] as const;

export type NutrientKey = (typeof nutrientKeys)[number];
export type Nutrients = Partial<Record<NutrientKey, number>>;
export type NutrientGroup = "macronutrients" | "fats" | "other" | "vitamins" | "minerals";

export interface NutrientDefinition {
  key: NutrientKey;
  name: string;
  unit: "kcal" | "g" | "mg" | "µg";
  group: NutrientGroup;
  indent?: boolean;
  /** Daily reference value; personal goals replace it for energy and macronutrients. */
  reference?: number;
  /** "minimum" should be reached, "maximum" should not be exceeded. */
  kind?: "minimum" | "maximum";
}

// Vitamins and minerals: reference values from EU regulation 1169/2011; choline, fibre and caffeine: EFSA.
export const nutrientDefinitions: NutrientDefinition[] = [
  { key: "energy", name: "Energie", unit: "kcal", group: "macronutrients", reference: 2000 },
  { key: "proteins", name: "Bílkoviny", unit: "g", group: "macronutrients", reference: 50 },
  { key: "carbohydrates", name: "Sacharidy", unit: "g", group: "macronutrients", reference: 260 },
  {
    key: "sugars",
    name: "z toho cukry",
    unit: "g",
    group: "macronutrients",
    indent: true,
    reference: 90,
    kind: "maximum",
  },
  { key: "fiber", name: "Vláknina", unit: "g", group: "macronutrients", reference: 25, kind: "minimum" },
  { key: "salt", name: "Sůl", unit: "g", group: "macronutrients", reference: 6, kind: "maximum" },
  { key: "fat", name: "Tuky", unit: "g", group: "fats", reference: 70 },
  {
    key: "saturatedFat",
    name: "nasycené",
    unit: "g",
    group: "fats",
    indent: true,
    reference: 20,
    kind: "maximum",
  },
  { key: "monounsaturatedFat", name: "mononenasycené", unit: "g", group: "fats", indent: true },
  { key: "polyunsaturatedFat", name: "polynenasycené", unit: "g", group: "fats", indent: true },
  { key: "omega3", name: "omega-3", unit: "g", group: "fats", indent: true },
  { key: "transFat", name: "trans mastné kyseliny", unit: "g", group: "fats", indent: true },
  { key: "cholesterol", name: "Cholesterol", unit: "mg", group: "fats", reference: 300, kind: "maximum" },
  { key: "water", name: "Voda v jídle a pití", unit: "g", group: "other" },
  { key: "caffeine", name: "Kofein", unit: "mg", group: "other", reference: 400, kind: "maximum" },
  { key: "alcohol", name: "Alkohol", unit: "g", group: "other" },
  { key: "vitaminA", name: "Vitamin A", unit: "µg", group: "vitamins", reference: 800, kind: "minimum" },
  { key: "vitaminD", name: "Vitamin D", unit: "µg", group: "vitamins", reference: 5, kind: "minimum" },
  { key: "vitaminE", name: "Vitamin E", unit: "mg", group: "vitamins", reference: 12, kind: "minimum" },
  { key: "vitaminK", name: "Vitamin K", unit: "µg", group: "vitamins", reference: 75, kind: "minimum" },
  { key: "vitaminC", name: "Vitamin C", unit: "mg", group: "vitamins", reference: 80, kind: "minimum" },
  {
    key: "vitaminB1",
    name: "Vitamin B1 (thiamin)",
    unit: "mg",
    group: "vitamins",
    reference: 1.1,
    kind: "minimum",
  },
  {
    key: "vitaminB2",
    name: "Vitamin B2 (riboflavin)",
    unit: "mg",
    group: "vitamins",
    reference: 1.4,
    kind: "minimum",
  },
  {
    key: "vitaminB3",
    name: "Vitamin B3 (niacin)",
    unit: "mg",
    group: "vitamins",
    reference: 16,
    kind: "minimum",
  },
  {
    key: "vitaminB5",
    name: "Vitamin B5 (kys. pantothenová)",
    unit: "mg",
    group: "vitamins",
    reference: 6,
    kind: "minimum",
  },
  { key: "vitaminB6", name: "Vitamin B6", unit: "mg", group: "vitamins", reference: 1.4, kind: "minimum" },
  {
    key: "vitaminB7",
    name: "Vitamin B7 (biotin)",
    unit: "µg",
    group: "vitamins",
    reference: 50,
    kind: "minimum",
  },
  {
    key: "vitaminB9",
    name: "Vitamin B9 (kys. listová)",
    unit: "µg",
    group: "vitamins",
    reference: 200,
    kind: "minimum",
  },
  { key: "vitaminB12", name: "Vitamin B12", unit: "µg", group: "vitamins", reference: 2.5, kind: "minimum" },
  { key: "choline", name: "Cholin", unit: "mg", group: "vitamins", reference: 400, kind: "minimum" },
  { key: "calcium", name: "Vápník", unit: "mg", group: "minerals", reference: 800, kind: "minimum" },
  { key: "iron", name: "Železo", unit: "mg", group: "minerals", reference: 14, kind: "minimum" },
  { key: "magnesium", name: "Hořčík", unit: "mg", group: "minerals", reference: 375, kind: "minimum" },
  { key: "phosphorus", name: "Fosfor", unit: "mg", group: "minerals", reference: 700, kind: "minimum" },
  { key: "potassium", name: "Draslík", unit: "mg", group: "minerals", reference: 2000, kind: "minimum" },
  { key: "zinc", name: "Zinek", unit: "mg", group: "minerals", reference: 10, kind: "minimum" },
  { key: "copper", name: "Měď", unit: "mg", group: "minerals", reference: 1, kind: "minimum" },
  { key: "manganese", name: "Mangan", unit: "mg", group: "minerals", reference: 2, kind: "minimum" },
  { key: "selenium", name: "Selen", unit: "µg", group: "minerals", reference: 55, kind: "minimum" },
  { key: "iodine", name: "Jód", unit: "µg", group: "minerals", reference: 150, kind: "minimum" },
];

export const nutrientByKey = Object.fromEntries(
  nutrientDefinitions.map((definition) => [definition.key, definition]),
) as Record<NutrientKey, NutrientDefinition>;

export const nutrientGroups: { key: NutrientGroup; title: string }[] = [
  { key: "macronutrients", title: "Základní živiny" },
  { key: "fats", title: "Tuky" },
  { key: "vitamins", title: "Vitaminy" },
  { key: "minerals", title: "Minerály" },
  { key: "other", title: "Ostatní" },
];

export function scaleNutrients(nutrients: Nutrients, factor: number): Nutrients {
  const result: Nutrients = {};
  for (const key of nutrientKeys) {
    const value = nutrients[key];
    if (value !== undefined) {
      result[key] = value * factor;
    }
  }
  return result;
}

export function sumNutrients(items: Nutrients[]): Nutrients {
  const result: Nutrients = {};
  for (const item of items) {
    for (const key of nutrientKeys) {
      const value = item[key];
      if (value !== undefined) {
        result[key] = (result[key] ?? 0) + value;
      }
    }
  }
  return result;
}

export function energyFromMacronutrients(nutrients: Nutrients): number {
  return (
    4 * (nutrients.proteins ?? 0) +
    4 * (nutrients.carbohydrates ?? 0) +
    9 * (nutrients.fat ?? 0) +
    2 * (nutrients.fiber ?? 0) +
    7 * (nutrients.alcohol ?? 0)
  );
}
