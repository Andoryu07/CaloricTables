import type { ActivityLevel, Aim, Profile, Sex } from "../logic/goals";
import { numberToInput, parseNumber } from "../logic/format";

export interface BodyValues {
  name: string;
  sex: Sex;
  birthYear: string;
  height: string;
  weight: string;
  targetWeight: string;
  activity: ActivityLevel;
  aim: Aim;
  weeklyChange: number;
}

export const paces: Record<Aim, number[]> = { lose: [0.25, 0.5, 0.75], maintain: [], gain: [0.25, 0.5] };

export function bodyValuesOf(profile: Profile | null): BodyValues {
  return {
    name: profile?.name ?? "",
    sex: profile?.sex ?? "female",
    birthYear: profile ? String(profile.birthYear) : "",
    height: numberToInput(profile?.heightCm),
    weight: numberToInput(profile?.weightKg),
    targetWeight: numberToInput(profile?.targetWeightKg),
    activity: profile?.activity ?? "light",
    aim: profile?.aim ?? "maintain",
    weeklyChange: profile?.weeklyChangeKg ?? 0.5,
  };
}

/** Returns null until the values make sense for a person. */
export function profileOf(values: BodyValues): Profile | null {
  const birthYear = parseNumber(values.birthYear);
  const heightCm = parseNumber(values.height);
  const weightKg = parseNumber(values.weight);
  const targetWeightKg = parseNumber(values.targetWeight);
  const currentYear = new Date().getFullYear();
  if (
    birthYear === null ||
    birthYear < currentYear - 110 ||
    birthYear > currentYear - 10 ||
    heightCm === null ||
    heightCm < 100 ||
    heightCm > 230 ||
    weightKg === null ||
    weightKg < 25 ||
    weightKg > 350
  ) {
    return null;
  }
  return {
    name: values.name.trim(),
    sex: values.sex,
    birthYear,
    heightCm,
    weightKg,
    targetWeightKg: values.aim === "maintain" ? null : targetWeightKg,
    activity: values.activity,
    aim: values.aim,
    weeklyChangeKg: paces[values.aim].includes(values.weeklyChange) ? values.weeklyChange : 0.5,
  };
}
