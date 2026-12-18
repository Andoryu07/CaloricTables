import { nutrientByKey, type NutrientKey } from "./nutrients";

const formatters = [0, 1, 2].map(
  (digits) => new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: digits }),
);

export function formatNumber(value: number, digits: 0 | 1 | 2 = 0): string {
  return formatters[digits].format(Object.is(value, -0) ? 0 : value);
}

export function formatNutrient(key: NutrientKey, value: number, withUnit = true): string {
  const { unit } = nutrientByKey[key];
  const digits = unit === "kcal" || value >= 100 ? 0 : value < 1 && value > 0 ? 2 : 1;
  return withUnit ? `${formatNumber(value, digits)} ${unit}` : formatNumber(value, digits);
}

export function formatWater(milliliters: number): string {
  return milliliters >= 1000
    ? `${formatNumber(milliliters / 1000, 2)} l`
    : `${formatNumber(milliliters)} ml`;
}

/** Reads a number typed with a Czech decimal comma; returns null for anything else. */
export function parseNumber(text: string): number | null {
  const normalized = text.replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(normalized)) {
    return null;
  }
  return Number(normalized);
}

export function numberToInput(value: number | undefined | null): string {
  return value === undefined || value === null ? "" : String(Math.round(value * 100) / 100).replace(".", ",");
}

/** Czech plural: plural(3, "den", "dny", "dní") */
export function plural(count: number, one: string, few: string, many: string): string {
  if (count === 1) {
    return one;
  }
  return Number.isInteger(count) && count >= 2 && count <= 4 ? few : many;
}

export function countText(count: number, one: string, few: string, many: string): string {
  return `${formatNumber(count)} ${plural(count, one, few, many)}`;
}
