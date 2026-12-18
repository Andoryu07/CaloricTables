import type { Food, FoodCategory, Portion } from "../database/database";
import { normalizeText } from "../logic/foodSearch";
import { energyFromMacronutrients, type NutrientKey, type Nutrients } from "../logic/nutrients";
import { categoryEmoji } from "./categories";

const searchUrl = "https://search.openfoodfacts.org/search";
const productUrl = "https://world.openfoodfacts.org/api/v2/product/";
const fields =
  "code,product_name,product_name_cs,brands,nutriments,nutrition_data_per,serving_quantity,product_quantity,product_quantity_unit,quantity,categories_tags";

export interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  product_name_cs?: string;
  brands?: string | string[];
  nutriments?: Record<string, number | string | undefined>;
  nutrition_data_per?: string;
  serving_quantity?: number | string;
  product_quantity?: number | string;
  product_quantity_unit?: string;
  quantity?: string;
  categories_tags?: string[];
}

// Open Food Facts keeps all values in grams; the factor converts them to our units.
const nutrientFields: [NutrientKey, string[], number][] = [
  ["proteins", ["proteins"], 1],
  ["carbohydrates", ["carbohydrates"], 1],
  ["sugars", ["sugars"], 1],
  ["fiber", ["fiber"], 1],
  ["fat", ["fat"], 1],
  ["saturatedFat", ["saturated-fat"], 1],
  ["monounsaturatedFat", ["monounsaturated-fat"], 1],
  ["polyunsaturatedFat", ["polyunsaturated-fat"], 1],
  ["transFat", ["trans-fat"], 1],
  ["omega3", ["omega-3-fat"], 1],
  ["cholesterol", ["cholesterol"], 1e3],
  ["salt", ["salt"], 1],
  ["caffeine", ["caffeine"], 1e3],
  ["vitaminA", ["vitamin-a"], 1e6],
  ["vitaminD", ["vitamin-d"], 1e6],
  ["vitaminE", ["vitamin-e"], 1e3],
  ["vitaminK", ["vitamin-k"], 1e6],
  ["vitaminC", ["vitamin-c"], 1e3],
  ["vitaminB1", ["vitamin-b1"], 1e3],
  ["vitaminB2", ["vitamin-b2"], 1e3],
  ["vitaminB3", ["vitamin-pp"], 1e3],
  ["vitaminB5", ["pantothenic-acid"], 1e3],
  ["vitaminB6", ["vitamin-b6"], 1e3],
  ["vitaminB7", ["biotin"], 1e6],
  ["vitaminB9", ["vitamin-b9", "folates"], 1e6],
  ["vitaminB12", ["vitamin-b12"], 1e6],
  ["choline", ["choline"], 1e3],
  ["calcium", ["calcium"], 1e3],
  ["iron", ["iron"], 1e3],
  ["magnesium", ["magnesium"], 1e3],
  ["phosphorus", ["phosphorus"], 1e3],
  ["potassium", ["potassium"], 1e3],
  ["zinc", ["zinc"], 1e3],
  ["copper", ["copper"], 1e3],
  ["manganese", ["manganese"], 1e3],
  ["selenium", ["selenium"], 1e6],
  ["iodine", ["iodine"], 1e6],
];

const ethanolDensity = 0.789;

const categoryRules: [string[], FoodCategory][] = [
  [["en:meals", "en:pizzas", "en:soups", "en:sandwiches"], "dishes"],
  [["en:seafood", "en:fishes"], "fish"],
  [
    ["en:meats", "en:meats-and-their-products", "en:sausages", "en:hams", "en:prepared-meats"],
    "meatAndSausages",
  ],
  [["en:snacks", "en:sweet-snacks", "en:confectioneries", "en:desserts", "en:chocolates"], "sweets"],
  [["en:dairies", "en:cheeses", "en:milks", "en:yogurts", "en:eggs"], "dairy"],
  [["en:breads", "en:pastries", "en:viennoiseries"], "bakery"],
  [["en:beverages", "en:waters", "en:sodas"], "beverages"],
  [["en:condiments", "en:sauces", "en:spices", "en:fats"], "spices"],
  [["en:fruits", "en:fruits-based-foods"], "fruit"],
  [["en:vegetables", "en:vegetables-based-foods"], "vegetables"],
  [
    ["en:cereals-and-potatoes", "en:pastas", "en:rices", "en:legumes", "en:breakfast-cereals", "en:nuts"],
    "dryGoods",
  ],
];

function numberOf(value: unknown): number | null {
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) && number >= 0 ? number : null;
}

function nutrientsOf(nutriments: Record<string, unknown>): Nutrients {
  const nutrients: Nutrients = {};
  for (const [key, names, factor] of nutrientFields) {
    for (const name of names) {
      const value = numberOf(nutriments[`${name}_100g`]);
      if (value !== null && value <= 100) {
        nutrients[key] = value * factor;
        break;
      }
    }
  }
  const sodium = numberOf(nutriments["sodium_100g"]);
  if (nutrients.salt === undefined && sodium !== null && sodium <= 40) {
    nutrients.salt = sodium * 2.5;
  }
  const alcoholByVolume = numberOf(nutriments["alcohol_100g"]);
  if (alcoholByVolume !== null && alcoholByVolume <= 100) {
    nutrients.alcohol = alcoholByVolume * ethanolDensity;
  }
  const kilocalories = numberOf(nutriments["energy-kcal_100g"]);
  const kilojoules = numberOf(nutriments["energy-kj_100g"]) ?? numberOf(nutriments["energy_100g"]);
  const energy = kilocalories ?? (kilojoules !== null ? kilojoules / 4.184 : null);
  if (energy !== null && energy <= 950) {
    nutrients.energy = energy;
  } else if (
    nutrients.proteins !== undefined &&
    nutrients.carbohydrates !== undefined &&
    nutrients.fat !== undefined
  ) {
    nutrients.energy = energyFromMacronutrients(nutrients);
  }
  return nutrients;
}

function categoryOf(tags: string[]): FoodCategory {
  return categoryRules.find(([ruleTags]) => ruleTags.some((tag) => tags.includes(tag)))?.[1] ?? "other";
}

export function foodFromProduct(product: OpenFoodFactsProduct): Food | null {
  const name = (product.product_name_cs || product.product_name || "").replace(/\s+/g, " ").trim();
  if (!product.code || !name) {
    return null;
  }
  const brands = Array.isArray(product.brands) ? product.brands : (product.brands ?? "").split(",");
  const brand = brands[0]?.replace(/^\w\w:/, "").trim() || undefined;
  const category = categoryOf(product.categories_tags ?? []);
  const unitText = (product.product_quantity_unit ?? "").toLowerCase();
  const isLiquid =
    unitText === "ml" ||
    product.nutrition_data_per === "100ml" ||
    /\d\s*(ml|cl|l)\b/i.test(product.quantity ?? "");
  const portions: Portion[] = [];
  const serving = numberOf(product.serving_quantity);
  if (serving && serving <= 2000) {
    portions.push({ label: "porce", amount: serving });
  }
  const packageAmount = numberOf(product.product_quantity);
  if (packageAmount && packageAmount <= 5000 && packageAmount !== serving) {
    portions.push({ label: "celé balení", amount: packageAmount });
  }
  return {
    id: `o:${product.code}`,
    barcode: product.code,
    name: name.charAt(0).toUpperCase() + name.slice(1),
    brand: brand ? brand.charAt(0).toUpperCase() + brand.slice(1) : undefined,
    category,
    icon: categoryEmoji[category],
    unit: isLiquid ? "ml" : "g",
    portions,
    nutrients: nutrientsOf(product.nutriments ?? {}),
    source: "openFoodFacts",
    updatedAt: Date.now(),
  };
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(12_000);
  const response = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!response.ok && response.status !== 404) {
    throw new Error(`Open Food Facts answered ${response.status}`);
  }
  return response.json();
}

async function searchOnce(query: string, signal?: AbortSignal): Promise<Food[]> {
  const parameters = new URLSearchParams({ q: query, langs: "cs", page_size: "30", fields });
  const result = (await fetchJson(`${searchUrl}?${parameters}`, signal)) as { hits?: OpenFoodFactsProduct[] };
  return (result.hits ?? [])
    .map(foodFromProduct)
    .filter((food): food is Food => food !== null && food.nutrients.energy !== undefined);
}

export async function searchProducts(query: string, signal?: AbortSignal): Promise<Food[]> {
  const words = query
    .replace(/[^\p{L}\p{N}%,. ]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) {
    return [];
  }
  const exact = await searchOnce(words.join(" "), signal);
  if (exact.length > 0 || words.length === 1) {
    return exact;
  }
  // A brand together with a name finds nothing at once, so search for any word and keep the best matches.
  const tokens = words.map(normalizeText).filter(Boolean);
  const matches = (food: Food) => {
    const text = normalizeText(`${food.name} ${food.brand ?? ""}`);
    return tokens.filter((token) => text.includes(token)).length;
  };
  return (await searchOnce(words.join(" OR "), signal))
    .filter((food) => matches(food) >= Math.min(2, tokens.length))
    .sort((first, second) => matches(second) - matches(first));
}

export async function findProduct(barcode: string): Promise<Food | null> {
  const result = (await fetchJson(`${productUrl}${encodeURIComponent(barcode)}.json?fields=${fields}`)) as {
    product?: OpenFoodFactsProduct;
  };
  return result.product ? foodFromProduct({ ...result.product, code: barcode }) : null;
}
