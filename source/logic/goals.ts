export type Sex = "female" | "male";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "high" | "veryHigh";
export type Aim = "lose" | "maintain" | "gain";

export interface Profile {
  name: string;
  sex: Sex;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number | null;
  activity: ActivityLevel;
  aim: Aim;
  /** Planned weight change in kilograms a week, always positive. */
  weeklyChangeKg: number;
}

export interface Goals {
  energy: number;
  proteins: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sugars: number;
  saturatedFat: number;
  salt: number;
  water: number;
}

export const activityLevels: { key: ActivityLevel; title: string; description: string; factor: number }[] = [
  { key: "sedentary", title: "Minimální", description: "Sedavé zaměstnání, skoro žádný pohyb", factor: 1.2 },
  { key: "light", title: "Lehká", description: "Procházky nebo cvičení 1–3× týdně", factor: 1.375 },
  { key: "moderate", title: "Střední", description: "Cvičení 3–5× týdně", factor: 1.55 },
  { key: "high", title: "Vysoká", description: "Cvičení 6–7× týdně", factor: 1.725 },
  {
    key: "veryHigh",
    title: "Velmi vysoká",
    description: "Fyzická práce nebo dvoufázové tréninky",
    factor: 1.9,
  },
];

export const aims: { key: Aim; title: string; icon: string }[] = [
  { key: "lose", title: "Zhubnout", icon: "📉" },
  { key: "maintain", title: "Udržet váhu", icon: "⚖️" },
  { key: "gain", title: "Přibrat", icon: "📈" },
];

const energyPerKilogram = 7700;
export const minimumEnergy: Record<Sex, number> = { female: 1200, male: 1500 };

export function ageOf(profile: Profile, year = new Date().getFullYear()): number {
  return year - profile.birthYear;
}

export function bodyMassIndex(weightKg: number, heightCm: number): number {
  return weightKg / (heightCm / 100) ** 2;
}

/** Basal metabolic rate by the Mifflin-St Jeor equation. */
export function basalEnergy(profile: Profile, year?: number): number {
  return (
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * ageOf(profile, year) +
    (profile.sex === "male" ? 5 : -161)
  );
}

export function maintenanceEnergy(profile: Profile, year?: number): number {
  const level = activityLevels.find((candidate) => candidate.key === profile.activity) ?? activityLevels[0];
  return basalEnergy(profile, year) * level.factor;
}

/** Weight loss is not planned for minors and for people who are already underweight. */
export function canPlanWeightLoss(profile: Profile, year?: number): boolean {
  return ageOf(profile, year) >= 18 && bodyMassIndex(profile.weightKg, profile.heightCm) >= 18.5;
}

export interface SuggestedGoals {
  goals: Goals;
  maintenance: number;
  isLimitedByMinimum: boolean;
}

export function suggestGoals(profile: Profile, year?: number): SuggestedGoals {
  const maintenance = maintenanceEnergy(profile, year);
  const aim = profile.aim === "lose" && !canPlanWeightLoss(profile, year) ? "maintain" : profile.aim;
  const dailyChange = (profile.weeklyChangeKg * energyPerKilogram) / 7;
  const wanted = maintenance + (aim === "lose" ? -dailyChange : aim === "gain" ? dailyChange : 0);
  const minimum = aim === "lose" ? Math.min(minimumEnergy[profile.sex], maintenance) : 0;
  const energy = Math.round(Math.max(wanted, minimum) / 10) * 10;
  // Protein by weight, at most for a body mass index of 27 so that the goal stays realistic.
  const referenceWeight = Math.min(profile.weightKg, 27 * (profile.heightCm / 100) ** 2);
  const proteinPerKilogram = aim === "lose" ? 1.6 : aim === "gain" ? 1.8 : 1.4;
  const proteins = Math.round(Math.min(referenceWeight * proteinPerKilogram, (energy * 0.3) / 4));
  const fat = Math.round((energy * 0.3) / 9);
  const carbohydrates = Math.max(0, Math.round((energy - proteins * 4 - fat * 9) / 4));
  return {
    maintenance: Math.round(maintenance),
    isLimitedByMinimum: wanted < minimum,
    goals: {
      energy,
      proteins,
      carbohydrates,
      fat,
      fiber: Math.max(25, Math.round((energy / 1000) * 14)),
      sugars: Math.round((energy * 0.18) / 4),
      saturatedFat: Math.round((energy * 0.1) / 9),
      salt: 6,
      water: Math.min(4000, Math.max(1500, Math.round((profile.weightKg * 30) / 100) * 100)),
    },
  };
}

export const defaultGoals: Goals = {
  energy: 2000,
  proteins: 90,
  carbohydrates: 260,
  fat: 67,
  fiber: 28,
  sugars: 90,
  saturatedFat: 22,
  salt: 6,
  water: 2000,
};
