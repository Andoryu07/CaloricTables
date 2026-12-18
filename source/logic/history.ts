import type { AchievementStatistics } from "../data/achievements";
import type {
  ActivityEntry,
  DiaryEntry,
  GoalsRecord,
  Preferences,
  SupplementRecord,
  WaterEntry,
} from "../database/database";
import type { DateText } from "./dates";
import { groupByDate, summarizeDay, type DaySummary } from "./diary";
import { defaultGoals, type Goals } from "./goals";
import { streakOf, type Streak } from "./streaks";

export interface HistoryInput {
  entries: DiaryEntry[];
  water: WaterEntry[];
  activities: ActivityEntry[];
  supplementRecords: SupplementRecord[];
  goals: GoalsRecord[];
  preferences: Preferences;
}

export interface DayResult extends DaySummary {
  date: DateText;
  goals: Goals;
  hasFood: boolean;
  isWaterGoalMet: boolean;
  isEnergyGoalMet: boolean;
}

/** Goals valid on a day: the newest record that had already started, otherwise the first one. */
export function goalsOn(records: GoalsRecord[], date: DateText): Goals {
  const sorted = [...records].sort((first, second) => first.from.localeCompare(second.from));
  return sorted.filter((record) => record.from <= date).at(-1) ?? sorted[0] ?? defaultGoals;
}

export function isNearEnergyGoal(energy: number, goal: number): boolean {
  return goal > 0 && Math.abs(energy - goal) <= goal * 0.1;
}

export function dayResults(input: HistoryInput): Map<DateText, DayResult> {
  const entries = groupByDate(input.entries);
  const water = groupByDate(input.water);
  const activities = groupByDate(input.activities);
  const supplementRecords = groupByDate(input.supplementRecords);
  const dates = new Set([
    ...entries.keys(),
    ...water.keys(),
    ...activities.keys(),
    ...supplementRecords.keys(),
  ]);
  const results = new Map<DateText, DayResult>();
  for (const date of dates) {
    const goals = goalsOn(input.goals, date);
    const dayEntries = entries.get(date) ?? [];
    const summary = summarizeDay(
      {
        entries: dayEntries,
        water: water.get(date) ?? [],
        activities: activities.get(date) ?? [],
        supplementRecords: supplementRecords.get(date) ?? [],
      },
      goals,
      input.preferences,
    );
    results.set(date, {
      ...summary,
      date,
      goals,
      hasFood: dayEntries.length > 0,
      isWaterGoalMet: summary.drunkWater >= goals.water,
      isEnergyGoalMet:
        dayEntries.length > 0 && isNearEnergyGoal(summary.nutrients.energy ?? 0, summary.energyGoal),
    });
  }
  return results;
}

export interface Streaks {
  food: Streak;
  water: Streak;
}

export function streaksFrom(results: Map<DateText, DayResult>, today: DateText): Streaks {
  const days = [...results.values()];
  return {
    food: streakOf(
      days.filter((day) => day.hasFood).map((day) => day.date),
      today,
    ),
    water: streakOf(
      days.filter((day) => day.isWaterGoalMet).map((day) => day.date),
      today,
    ),
  };
}

const fruitAndVegetableGrams = 400;

export function achievementStatistics(
  input: HistoryInput,
  results: Map<DateText, DayResult>,
  counts: Pick<AchievementStatistics, "recipeCount" | "customFoodCount" | "weightCount">,
  today: DateText,
): AchievementStatistics {
  const days = [...results.values()].filter((day) => day.date <= today);
  const streaks = streaksFrom(results, today);
  const greens = new Map<DateText, number>();
  for (const entry of input.entries) {
    if (entry.category === "fruit" || entry.category === "vegetables") {
      greens.set(entry.date, (greens.get(entry.date) ?? 0) + entry.amount);
    }
  }
  return {
    ...counts,
    entryCount: input.entries.length,
    loggedDays: days.filter((day) => day.hasFood).length,
    longestStreak: streaks.food.longest,
    waterGoalDays: days.filter((day) => day.isWaterGoalMet).length,
    longestWaterStreak: streaks.water.longest,
    // An unfinished today does not count yet, the energy may still change.
    energyGoalDays: days.filter((day) => day.isEnergyGoalMet && day.date < today).length,
    proteinGoalDays: days.filter((day) => day.hasFood && (day.nutrients.proteins ?? 0) >= day.goals.proteins)
      .length,
    fiberGoalDays: days.filter((day) => day.hasFood && (day.nutrients.fiber ?? 0) >= day.goals.fiber).length,
    supplementDays: new Set(input.supplementRecords.map((record) => record.date)).size,
    activityCount: input.activities.length,
    scannedCount: input.entries.filter((entry) => entry.isScanned).length,
    differentFoods: new Set(input.entries.map((entry) => entry.foodId ?? entry.name)).size,
    fruitAndVegetableDays: [...greens.values()].filter((grams) => grams >= fruitAndVegetableGrams).length,
  };
}
