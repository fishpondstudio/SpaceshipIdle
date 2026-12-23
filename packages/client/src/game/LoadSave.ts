import { jsonDecode, jsonEncode } from "@project/shared/src/utils/Serialization";
import { G } from "../utils/Global";
import { BackupCount, BackupInterval, SaveKey } from "./definitions/Constant";
import { pickFile, saveToFile } from "./FilePicker";
import type { GameState, SaveGame } from "./GameState";
import { showError } from "./logic/AlertLogic";
import { resourceOf } from "./logic/ResourceLogic";
import { compress, decompress, deleteFile, readFile, writeFile } from "./NativeUtils";
import { decodeSave, encodeSave, SaveError, SaveProblem } from "./SaveFormat";

export type LoadResult =
   | { status: "found"; save: SaveGame }
   | { status: "missing" }
   | { status: "error"; error: SaveError; raw?: Uint8Array };

export async function loadGame(): Promise<LoadResult> {
   const file = await readFile(SaveKey);
   switch (file.status) {
      case "missing":
         return file;
      case "error":
         return {
            status: "error",
            error: new SaveError(file.raw ? SaveProblem.Damaged : SaveProblem.Unreadable, file.error),
            raw: file.raw,
         };
      case "found":
         try {
            return { status: "found", save: decodeSave(file.data).save };
         } catch (error) {
            return {
               status: "error",
               error: error instanceof SaveError ? error : new SaveError(SaveProblem.Damaged, String(error)),
               raw: file.getRaw(),
            };
         }
   }
}

let isSaving = false;
let isReplacing = false;
let queue: Promise<unknown> = Promise.resolve();
let hold: Promise<unknown> = Promise.resolve();
let nextSave: Promise<void> | null = null;

/** Until this is called, and again after `stopSaving`, `saveGame` does nothing */
export function startSaving(): void {
   isSaving = true;
}

export function stopSaving(): void {
   isSaving = false;
}

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
   const result = queue.then(operation);
   queue = result.catch(() => {});
   return result;
}

async function waitForHold(): Promise<void> {
   let current: Promise<unknown>;
   do {
      current = hold;
      await current;
   } while (current !== hold);
}

export function saveGame(): Promise<void> {
   if (!isSaving) {
      return Promise.resolve();
   }
   if (!nextSave) {
      nextSave = enqueue(async () => {
         await waitForHold();
         // The game is captured below, so a save requested from now on needs a write of its own
         nextSave = null;
         if (!isSaving) {
            return;
         }
         const data = encodeSave(G.save);
         await writeFile(SaveKey, data);
         enqueue(() => backupIfDue(data)).catch(reportError);
      });
   }
   return nextSave;
}

/** For saves that nothing waits for */
export function autoSave(): void {
   saveGame().catch(reportError);
}

function reportError(error: unknown): void {
   console.error(error);
   showError(String(error));
}

/**
 * Saves the result of a change that takes several steps. Saves requested before it is complete wait for it. If it
 * fails, saving stops, because the game in memory is no longer consistent.
 */
export async function saveAfter(change: () => Promise<void>): Promise<void> {
   const running = change().catch((error) => {
      stopSaving();
      throw error;
   });
   hold = Promise.allSettled([hold, running]);
   await running;
   await saveGame();
}

export async function saveBeforeClosing(): Promise<void> {
   if (isReplacing) {
      await queue;
   }
   await saveGame();
   // The save may have started a backup
   await queue;
}

/**
 * Runs an operation that replaces the save. On success saving stays off, so that the game in memory cannot overwrite
 * the new save before the page is reloaded.
 */
async function replaceSave(operation: () => Promise<void>): Promise<void> {
   if (isReplacing) {
      throw new Error("The save is already being replaced");
   }
   const wasSaving = isSaving;
   isReplacing = true;
   isSaving = false;
   try {
      await enqueue(async () => {
         await waitForHold();
         await operation();
      });
   } catch (error) {
      isSaving = wasSaving;
      throw error;
   } finally {
      isReplacing = false;
   }
}

export function resetGame(): Promise<void> {
   return replaceSave(() => deleteFile(SaveKey));
}

/** Expects data from `pickSave`, which has checked it */
export function importSave(data: string): Promise<void> {
   return replaceSave(async () => {
      await writeBackup(encodeSave(G.save));
      await writeFile(SaveKey, data);
   });
}

export function restoreBackup(backup: Backup): Promise<void> {
   return replaceSave(() => writeFile(SaveKey, backup.data));
}

export interface Backup {
   name: string;
   time: number;
   data: string;
}

export async function loadBackups(): Promise<Backup[]> {
   const result: Backup[] = [];
   for (const name of getBackupNames()) {
      const file = await readFile(name);
      if (file.status !== "found") {
         continue;
      }
      try {
         result.push({ name, time: decodeSave(file.data).time, data: file.data });
      } catch (error) {
         console.warn(`Backup ${name} cannot be restored`, error);
      }
   }
   return result.sort((a, b) => b.time - a.time);
}

interface BackupSlot {
   name: string;
   time: number;
}

const EmptySlot = Number.NEGATIVE_INFINITY;
const UnreadableSlot = Number.POSITIVE_INFINITY;

let backupSlots: Promise<BackupSlot[]> | null = null;
let lastBackupAttempt = 0;

function getBackupNames(): string[] {
   return Array.from({ length: BackupCount }, (_, i) => `${SaveKey}_${i + 1}`);
}

function getBackupSlots(): Promise<BackupSlot[]> {
   backupSlots ??= Promise.all(
      getBackupNames().map(async (name) => {
         const file = await readFile(name);
         switch (file.status) {
            case "missing":
               return { name, time: EmptySlot };
            case "error":
               // Without its content we cannot tell whether it is worth keeping, so it is replaced last
               return { name, time: file.raw ? 0 : UnreadableSlot };
            case "found":
               return { name, time: getSaveTime(file.data) };
         }
      }),
   );
   return backupSlots;
}

function getSaveTime(data: string): number {
   try {
      const time = JSON.parse(data).time;
      return typeof time === "number" ? time : 0;
   } catch {
      return 0;
   }
}

async function writeBackup(data: string): Promise<void> {
   const slots = await getBackupSlots();
   const slot = slots.reduce((oldest, s) => (s.time < oldest.time ? s : oldest));
   await writeFile(slot.name, data);
   slot.time = getSaveTime(data);
}

async function backupIfDue(data: string): Promise<void> {
   if (!isSaving) {
      return;
   }
   const now = Date.now();
   const slots = await getBackupSlots();
   const isRecent = (time: number) => Math.abs(now - time) < BackupInterval;
   if (isRecent(lastBackupAttempt) || slots.some((slot) => isRecent(slot.time))) {
      return;
   }
   lastBackupAttempt = now;
   await writeBackup(data);
}

export async function exportSave(): Promise<void> {
   await exportRawSave(compress(encodeSave(G.save)));
}

export async function exportRawSave(raw: Uint8Array): Promise<void> {
   // The Swedish format is the ISO one, in local time
   const time = new Date().toLocaleString("sv-SE").replace(/[ :]/g, "-");
   await saveToFile(`SpaceshipIdle-${time}.save`, raw);
}

/** Returns null if the player cancels */
export async function pickSave(): Promise<string | null> {
   const raw = await pickFile();
   if (!raw) {
      return null;
   }
   const data = decompress(raw);
   if (!data) {
      throw new SaveError(SaveProblem.Damaged, "cannot decompress");
   }
   decodeSave(data);
   return data;
}

export async function saveGameStateToFile(gs: GameState): Promise<void> {
   await saveToFile(`SS-${gs.name}-Q${resourceOf("Quantum", gs.resources).used}.ship`, compress(jsonEncode(gs)));
}

/** Returns null if the player cancels */
export async function loadGameStateFromFile(): Promise<GameState | null> {
   const raw = await pickFile();
   return raw ? jsonDecode<GameState>(decompress(raw) ?? "") : null;
}
