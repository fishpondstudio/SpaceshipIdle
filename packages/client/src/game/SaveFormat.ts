import type { ValueOf } from "@project/shared/src/utils/Helper";
import { jsonDecode, jsonEncode } from "@project/shared/src/utils/Serialization";
import { $t, L } from "../utils/i18n";
import { SaveFileFormat, SaveFileVersion } from "./definitions/Constant";
import { DefaultShortcuts, GameOption } from "./GameOption";
import { GameData, GameState, type SaveGame } from "./GameState";

interface SaveFile {
   format: string;
   version: number;
   time: number;
   save: SaveGame;
}

export const SaveProblem = {
   Unreadable: "Unreadable",
   Damaged: "Damaged",
   Incompatible: "Incompatible",
} as const;

export type SaveProblem = ValueOf<typeof SaveProblem>;

export const SaveProblemLabel: Record<SaveProblem, () => string> = {
   Unreadable: () => $t(L.SaveFileUnreadable),
   Damaged: () => $t(L.SaveFileDamaged),
   Incompatible: () => $t(L.SaveFileIncompatible),
};

export class SaveError extends Error {
   problem: SaveProblem;
   detail: string;

   constructor(problem: SaveProblem, detail: string) {
      super(`${SaveProblemLabel[problem]()} (${detail})`);
      this.name = "SaveError";
      this.problem = problem;
      this.detail = detail;
   }
}

export function encodeSave(save: SaveGame): string {
   return jsonEncode({
      format: SaveFileFormat,
      version: SaveFileVersion,
      time: Date.now(),
      save,
   } satisfies SaveFile);
}

export function decodeSave(data: string): { time: number; save: SaveGame } {
   let file: SaveFile;
   try {
      file = jsonDecode<SaveFile>(data);
   } catch (error) {
      throw new SaveError(SaveProblem.Damaged, String(error));
   }
   if (kindOf(file) !== "Object") {
      throw new SaveError(SaveProblem.Damaged, "not an object");
   }
   if (file.format !== SaveFileFormat) {
      throw new SaveError(SaveProblem.Incompatible, `format ${file.format ?? "unknown"}`);
   }
   if (file.version !== SaveFileVersion) {
      throw new SaveError(SaveProblem.Incompatible, `version ${file.version}, supported: ${SaveFileVersion}`);
   }
   const { save, time } = file;
   if (typeof time !== "number") {
      throw new SaveError(SaveProblem.Damaged, "time");
   }
   if (kindOf(save) !== "Object") {
      throw new SaveError(SaveProblem.Damaged, "save");
   }

   save.state = checkAndFill("state", save.state, new GameState(), ["resources", "tiles", "unlockedTech"]);
   save.data = checkAndFill("data", save.data, new GameData(), ["galaxy"]);
   save.options = checkAndFill("options", save.options, new GameOption(), []);
   save.options.shortcuts = Object.assign({}, DefaultShortcuts, save.options.shortcuts);
   if (!Array.isArray(save.data.galaxy.starSystems)) {
      throw new SaveError(SaveProblem.Damaged, "data.galaxy.starSystems");
   }
   return { time, save };
}

/** Fields added since the save was written get their values from `defaults` */
function checkAndFill<T extends object>(name: string, value: T, defaults: T, required: (keyof T & string)[]): T {
   if (kindOf(value) !== "Object") {
      throw new SaveError(SaveProblem.Damaged, name);
   }
   for (const key of Object.keys(defaults) as (keyof T & string)[]) {
      const kind = kindOf(defaults[key]);
      if (kind === "Value") {
         continue;
      }
      const isMissing = !(key in value);
      if (isMissing ? required.includes(key) : kindOf(value[key]) !== kind) {
         throw new SaveError(SaveProblem.Damaged, `${name}.${key}`);
      }
   }
   return Object.assign(defaults, value);
}

function kindOf(value: unknown): "Map" | "Set" | "Array" | "Object" | "Value" {
   if (value instanceof Map) return "Map";
   if (value instanceof Set) return "Set";
   if (Array.isArray(value)) return "Array";
   return typeof value === "object" && value !== null ? "Object" : "Value";
}
