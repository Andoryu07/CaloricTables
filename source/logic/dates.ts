export type DateText = string;

export function dateText(date: Date): DateText {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function today(): DateText {
  return dateText(new Date());
}

export function parseDate(text: DateText): Date {
  const [year, month, day] = text.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(text: DateText, days: number): DateText {
  const date = parseDate(text);
  date.setDate(date.getDate() + days);
  return dateText(date);
}

export function dayDifference(from: DateText, to: DateText): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000);
}

/** The given number of days ending with the last one, oldest first. */
export function daysEnding(last: DateText, count: number): DateText[] {
  return Array.from({ length: count }, (_, index) => addDays(last, index - count + 1));
}

export function mondayOf(text: DateText): DateText {
  const weekday = (parseDate(text).getDay() + 6) % 7;
  return addDays(text, -weekday);
}

export function isDateText(text: unknown): text is DateText {
  return typeof text === "string" && /^\d{4}-\d{2}-\d{2}$/.test(text) && dateText(parseDate(text)) === text;
}

export const weekdayShort = ["ne", "po", "út", "st", "čt", "pá", "so"];
const weekdayLong = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];
export const monthNames = [
  "leden",
  "únor",
  "březen",
  "duben",
  "květen",
  "červen",
  "červenec",
  "srpen",
  "září",
  "říjen",
  "listopad",
  "prosinec",
];

export function shortDate(text: DateText): string {
  const date = parseDate(text);
  return `${date.getDate()}. ${date.getMonth() + 1}.`;
}

export function dayTitle(text: DateText, reference: DateText = today()): string {
  const difference = dayDifference(reference, text);
  if (difference === 0) {
    return "Dnes";
  }
  if (difference === -1) {
    return "Včera";
  }
  if (difference === 1) {
    return "Zítra";
  }
  const name = weekdayLong[parseDate(text).getDay()];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${shortDate(text)}`;
}
