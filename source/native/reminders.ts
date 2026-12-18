import { LocalNotifications, type LocalNotificationSchema } from "@capacitor/local-notifications";
import { database, type Reminders, type Supplement } from "../database/database";
import { readSettings } from "../database/operations";
import { addDays, parseDate, today } from "../logic/dates";
import { texts } from "../translations/cs";
import { isNative } from "./device";

const channelId = "reminders";
const streakDays = 7;

function timeOf(text: string): { hour: number; minute: number } {
  const [hour, minute] = text.split(":").map(Number);
  return { hour, minute };
}

function daily(id: number, time: string, title: string, body: string): LocalNotificationSchema {
  return {
    id,
    title,
    body,
    channelId,
    // Exact alarms would send the user to the system settings, a few minutes here do not matter.
    isExactNotification: false,
    schedule: { on: timeOf(time), allowWhileIdle: true },
  };
}

export function waterTimes(reminders: Reminders): string[] {
  const from = timeOf(reminders.waterFrom);
  const to = timeOf(reminders.waterTo);
  const times: string[] = [];
  const step = Math.max(1, reminders.waterEveryHours) * 60;
  for (let minutes = from.hour * 60 + from.minute; minutes <= to.hour * 60 + to.minute; minutes += step) {
    times.push(
      `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
    );
  }
  return times;
}

export function plannedReminders(
  reminders: Reminders,
  supplements: Supplement[],
  isTodayLogged: boolean,
  now: Date,
): LocalNotificationSchema[] {
  const planned: LocalNotificationSchema[] = [];
  if (reminders.isMealsEnabled) {
    planned.push(
      daily(101, reminders.breakfastTime, texts.reminders.breakfastTitle, texts.reminders.mealBody),
      daily(102, reminders.lunchTime, texts.reminders.lunchTitle, texts.reminders.mealBody),
      daily(103, reminders.dinnerTime, texts.reminders.dinnerTitle, texts.reminders.mealBody),
    );
  }
  if (reminders.isWaterEnabled) {
    waterTimes(reminders).forEach((time, index) => {
      planned.push(daily(200 + index, time, texts.reminders.waterTitle, texts.reminders.waterBody));
    });
  }
  if (reminders.isSupplementsEnabled) {
    const namesByTime = new Map<string, string[]>();
    for (const supplement of supplements.filter((candidate) => candidate.isActive)) {
      for (const time of supplement.times) {
        namesByTime.set(time, [...(namesByTime.get(time) ?? []), supplement.name]);
      }
    }
    [...namesByTime].forEach(([time, names], index) => {
      planned.push(daily(300 + index, time, texts.reminders.supplementsTitle, names.join(", ")));
    });
  }
  if (reminders.isStreakEnabled) {
    // Single dates instead of a daily repeat, so that a finished day stays quiet.
    const { hour, minute } = timeOf(reminders.streakTime);
    for (let offset = 0; offset < streakDays; offset += 1) {
      const at = parseDate(addDays(today(), offset));
      at.setHours(hour, minute);
      if (at > now && !(offset === 0 && isTodayLogged)) {
        planned.push({
          id: 400 + offset,
          title: texts.reminders.streakTitle,
          body: texts.reminders.streakBody,
          channelId,
          isExactNotification: false,
          schedule: { at, allowWhileIdle: true },
        });
      }
    }
  }
  return planned;
}

let queue: Promise<void> = Promise.resolve();

async function reschedule() {
  const [settings, supplements, entryCount] = await Promise.all([
    readSettings(),
    database.supplements.toArray(),
    database.entries.where("date").equals(today()).count(),
  ]);
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length > 0) {
    await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
  }
  const planned = plannedReminders(settings.reminders, supplements, entryCount > 0, new Date());
  if (planned.length === 0) {
    return;
  }
  await LocalNotifications.createChannel({
    id: channelId,
    name: texts.reminders.channelName,
    importance: 4,
  });
  await LocalNotifications.schedule({ notifications: planned });
}

/** Runs one after another, so that two quick changes do not mix their notifications. */
export function updateReminders(): Promise<void> {
  if (!isNative) {
    return Promise.resolve();
  }
  queue = queue.then(reschedule).catch((error: unknown) => console.error("Reminders failed", error));
  return queue;
}

export async function askForNotifications(): Promise<boolean> {
  if (!isNative) {
    return true;
  }
  const current = await LocalNotifications.checkPermissions();
  if (current.display === "granted") {
    return true;
  }
  return (await LocalNotifications.requestPermissions()).display === "granted";
}
