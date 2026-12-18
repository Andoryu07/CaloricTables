import { addDays, dayDifference, type DateText } from "./dates";

export interface Streak {
  current: number;
  longest: number;
  /** The streak still holds from yesterday, but today is not done yet. */
  isWaitingForToday: boolean;
}

/** Counts consecutive days; a missing today does not break the streak until the day ends. */
export function streakOf(days: Iterable<DateText>, today: DateText): Streak {
  const done = new Set([...days].filter((day) => day <= today));
  const sorted = [...done].sort();
  let longest = 0;
  let run = 0;
  let previous: DateText | null = null;
  for (const day of sorted) {
    run = previous !== null && dayDifference(previous, day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  const isTodayDone = done.has(today);
  let current = 0;
  let day = isTodayDone ? today : addDays(today, -1);
  while (done.has(day)) {
    current += 1;
    day = addDays(day, -1);
  }
  return { current, longest, isWaitingForToday: !isTodayDone && current > 0 };
}
