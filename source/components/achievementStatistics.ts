import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import type { AchievementStatistics } from "../data/achievements";
import { database } from "../database/database";
import { readHistory, useToday } from "../database/hooks";
import { achievementStatistics, dayResults } from "../logic/history";

export function useAchievementStatistics(): AchievementStatistics | undefined {
  const currentDay = useToday();
  const data = useLiveQuery(async () => {
    const [input, recipeCount, customFoodCount, weightCount] = await Promise.all([
      readHistory(),
      database.recipes.count(),
      database.foods.where("source").equals("custom").count(),
      database.weights.count(),
    ]);
    return { input, counts: { recipeCount, customFoodCount, weightCount } };
  });
  return useMemo(
    () =>
      data ? achievementStatistics(data.input, dayResults(data.input), data.counts, currentDay) : undefined,
    [data, currentDay],
  );
}
