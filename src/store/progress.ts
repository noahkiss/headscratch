// Saved progress, in the browser only (IndexedDB), with export and import.
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { SavedGame } from "../play/session";

export interface GameRecord {
  game: string;
  played: number;
  won: number;
  /** Best solve time per params string, in ms, for games won without Solve. */
  best: Record<string, number>;
  lastParams?: string;
}

export interface Settings {
  theme: "system" | "light" | "dark";
  showTimer: boolean;
  reduceMotion: boolean;
}

export const defaultSettings: Settings = { theme: "system", showTimer: true, reduceMotion: false };

interface Schema extends DBSchema {
  saves: { key: string; value: SavedGame };
  records: { key: string; value: GameRecord };
  settings: { key: string; value: Settings };
}

let dbp: Promise<IDBPDatabase<Schema>> | null = null;
function db() {
  dbp ??= openDB<Schema>("headscratch", 1, {
    upgrade(d) {
      d.createObjectStore("saves", { keyPath: "game" });
      d.createObjectStore("records", { keyPath: "game" });
      d.createObjectStore("settings");
    },
  });
  return dbp;
}

export async function loadSave(game: string) {
  return (await db()).get("saves", game);
}
export async function writeSave(save: SavedGame) {
  await (await db()).put("saves", save);
}
export async function deleteSave(game: string) {
  await (await db()).delete("saves", game);
}

export async function getRecord(game: string): Promise<GameRecord> {
  return (await (await db()).get("records", game)) ?? { game, played: 0, won: 0, best: {} };
}
export async function allRecords(): Promise<GameRecord[]> {
  return (await db()).getAll("records");
}
export async function updateRecord(game: string, fn: (r: GameRecord) => void) {
  const r = await getRecord(game);
  fn(r);
  await (await db()).put("records", r);
  return r;
}

export async function loadSettings(): Promise<Settings> {
  return { ...defaultSettings, ...((await (await db()).get("settings", "settings")) ?? {}) };
}
export async function writeSettings(s: Settings) {
  await (await db()).put("settings", s, "settings");
}

export interface ExportFile {
  app: "headscratch";
  version: 1;
  exportedAt: string;
  saves: SavedGame[];
  records: GameRecord[];
  settings: Settings;
}

export async function exportAll(): Promise<ExportFile> {
  const d = await db();
  return {
    app: "headscratch",
    version: 1,
    exportedAt: new Date().toISOString(),
    saves: await d.getAll("saves"),
    records: await d.getAll("records"),
    settings: await loadSettings(),
  };
}

/** Replace all progress with an export file. Throws on a file that is not one. */
export async function importAll(data: unknown) {
  const f = data as ExportFile;
  if (!f || f.app !== "headscratch" || f.version !== 1 || !Array.isArray(f.saves) || !Array.isArray(f.records)) {
    throw new Error("This is not a Headscratch progress file.");
  }
  const d = await db();
  const tx = d.transaction(["saves", "records", "settings"], "readwrite");
  await tx.objectStore("saves").clear();
  await tx.objectStore("records").clear();
  for (const s of f.saves) await tx.objectStore("saves").put(s);
  for (const r of f.records) await tx.objectStore("records").put(r);
  if (f.settings) await tx.objectStore("settings").put({ ...defaultSettings, ...f.settings }, "settings");
  await tx.done;
}
