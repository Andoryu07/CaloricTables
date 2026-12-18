import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState } from "react";
import { today, type DateText } from "../logic/dates";
import { summarizeDay, type DayData, type DaySummary } from "../logic/diary";
import type { Goals } from "../logic/goals";
import { dayResults, goalsOn, streaksFrom, type DayResult, type Streaks } from "../logic/history";
import { database, type Settings } from "./database";
import { readSettings } from "./operations";

/** Today's date; changes when the app is opened again on another day. */
export function useToday(): DateText {
  const [date, setDate] = useState(today);
  useEffect(() => {
    const update = () => setDate(today());
    const timer = window.setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return date;
}

export function useSettings(): Settings | undefined {
  return useLiveQuery(readSettings);
}

export interface Day extends DayData {
  goals: Goals;
  summary: DaySummary;
  settings: Settings;
}

export function useDay(date: DateText): Day | undefined {
  const day = useLiveQuery(async () => {
    const [entries, water, activities, supplementRecords, goalRecords, settings] = await Promise.all([
      database.entries.where("date").equals(date).sortBy("createdAt"),
      database.water.where("date").equals(date).sortBy("createdAt"),
      database.activities.where("date").equals(date).sortBy("createdAt"),
      database.supplementRecords.where("date").equals(date).toArray(),
      database.goals.toArray(),
      readSettings(),
    ]);
    const goals = goalsOn(goalRecords, date);
    const data: DayData = { entries, water, activities, supplementRecords };
    return { ...data, date, goals, settings, summary: summarizeDay(data, goals, settings.preferences) };
  }, [date]);
  // While another day loads, the previous one must not be shown under the new date.
  return day?.date === date ? day : undefined;
}

export async function readHistory() {
  const [entries, water, activities, supplementRecords, goals, settings] = await Promise.all([
    database.entries.toArray(),
    database.water.toArray(),
    database.activities.toArray(),
    database.supplementRecords.toArray(),
    database.goals.toArray(),
    readSettings(),
  ]);
  return { entries, water, activities, supplementRecords, goals, preferences: settings.preferences };
}

export interface History {
  results: Map<DateText, DayResult>;
  streaks: Streaks;
}

export function useHistory(): History | undefined {
  const currentDay = useToday();
  const input = useLiveQuery(readHistory);
  return useMemo(() => {
    if (!input) {
      return undefined;
    }
    const results = dayResults(input);
    return { results, streaks: streaksFrom(results, currentDay) };
  }, [input, currentDay]);
}
