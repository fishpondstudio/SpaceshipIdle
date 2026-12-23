import type { ValueOf } from "@project/shared/src/utils/Helper";
import { TypedEvent } from "@project/shared/src/utils/TypedEvent";
import type { Application, Texture } from "pixi.js";
import type { SaveGame } from "../game/GameState";
import { Languages } from "../game/Languages";
import type { Runtime } from "../game/logic/Runtime";
import { EN } from "../languages/en";
import type { Starfield } from "../scenes/Starfield";
import { L } from "./i18n";
import type { SceneManager } from "./SceneManager";

export const ShipMode = {
   Peace: 0,
   Battle: 1,
} as const;

export type ShipMode = ValueOf<typeof ShipMode>;

export const G: IGlobals = {
   scene: null!,
   starfield: null!,
   textures: null!,
   atlasUrl: null!,
   pixi: null!,
   save: null!,
   runtime: null!,
   speed: 1,
};

export interface IGlobals {
   scene: SceneManager;
   starfield: Starfield;
   textures: Map<string, Texture>;
   atlasUrl: Map<string, string>;
   pixi: Application;
   save: SaveGame;
   runtime: Runtime;
   speed: number;
}

export const OnLanguageChanged = new TypedEvent<void>();

export function setLanguage(lang: keyof typeof Languages) {
   if (G.save) {
      G.save.options.language = lang;
   }
   // Start from English, so that texts missing from this language do not stay in the previous one
   Object.assign(L, EN, Languages[lang]);
   OnLanguageChanged.emit();
}
