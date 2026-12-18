import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { today } from "../logic/dates";
import { isNative } from "../native/device";
import { database } from "./database";

const formatName = "kalornik-backup";
const formatVersion = 1;

interface Backup {
  format: string;
  version: number;
  createdAt: string;
  tables: Record<string, Record<string, unknown>[]>;
}

export async function createBackup(): Promise<string> {
  const tables: Backup["tables"] = {};
  for (const table of database.tables) {
    tables[table.name] = await table.toArray();
  }
  const backup: Backup = {
    format: formatName,
    version: formatVersion,
    createdAt: new Date().toISOString(),
    tables,
  };
  return JSON.stringify(backup);
}

export function parseBackup(text: string): Backup {
  const data: unknown = JSON.parse(text);
  const backup = data as Partial<Backup> | null;
  if (
    !backup ||
    backup.format !== formatName ||
    typeof backup.version !== "number" ||
    backup.version > formatVersion ||
    typeof backup.tables !== "object" ||
    backup.tables === null
  ) {
    throw new Error("This file is not a backup of the app");
  }
  for (const table of database.tables) {
    const rows = backup.tables[table.name];
    const key = table.schema.primKey.keyPath as string;
    if (
      rows !== undefined &&
      (!Array.isArray(rows) || rows.some((row) => typeof row !== "object" || typeof row?.[key] !== "string"))
    ) {
      throw new Error(`The backup has damaged data in ${table.name}`);
    }
  }
  return backup as Backup;
}

/** Replaces everything in the app; nothing changes when the backup cannot be stored. */
export async function restoreBackup(backup: Backup) {
  await database.transaction("rw", database.tables, async () => {
    for (const table of database.tables) {
      await table.clear();
      await table.bulkAdd(backup.tables[table.name] ?? []);
    }
  });
}

export async function shareFile(name: string, content: string, type: string, title: string) {
  if (isNative) {
    const file = await Filesystem.writeFile({
      path: name,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title, files: [file.uri] }).catch((error: unknown) => {
      // Closing the share sheet is not a failure.
      if (!/cancel/i.test(String((error as Error)?.message))) {
        throw error;
      }
    });
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function exportBackup() {
  await shareFile(
    `kalornik-zaloha-${today()}.json`,
    await createBackup(),
    "application/json",
    "Záloha Kalorníku",
  );
}

export async function deleteAllData() {
  await database.transaction("rw", database.tables, async () => {
    await Promise.all(database.tables.map((table) => table.clear()));
  });
}
