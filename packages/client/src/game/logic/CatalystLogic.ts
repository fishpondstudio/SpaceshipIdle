import { keysOf, shuffle } from "@project/shared/src/utils/Helper";
import { srand } from "@project/shared/src/utils/Random";
import { $t, L } from "../../utils/i18n";
import { Catalyst, CatalystCat, CatalystCatList, type ICatalystDefinition } from "../definitions/Catalyst";
import { CatalystPerCat } from "../definitions/Constant";
import type { GameState, SaveGame } from "../GameState";
import type { Multipliers } from "./IMultiplier";
import type { Runtime } from "./Runtime";
import type { RuntimeStat } from "./RuntimeStat";

export function getRequirement(def: ICatalystDefinition): string {
   return $t(L.CatalystBuild$1Different$2, def.amount, def.trait());
}

export function getEffect(def: ICatalystDefinition): string {
   const multipliers = Object.entries(def.multipliers).map(([key_, value]) => {
      const key = key_ as keyof Multipliers;
      switch (key) {
         case "damage":
            return $t(L.CatalystDamageMultiplier$1, value);
         case "hp":
            return $t(L.CatalystHPMultiplier$1, value);
         default:
            throw new Error(`Unknown multiplier: ${key}`);
      }
   });
   return `${$t(L.CatalystAll$1Get, def.trait())} ${multipliers.join(", ")}`;
}

export function getNextCatalystCat(cat: CatalystCat): CatalystCat | null {
   const keys = keysOf(CatalystCat);
   const idx = keys.indexOf(cat);
   if (idx === -1) return null;
   if (idx === keys.length - 1) return null;
   return keys[idx + 1] as CatalystCat;
}

export function getPreviousCatalystCat(cat: CatalystCat): CatalystCat | null {
   const idx = CatalystCatList.indexOf(cat);
   if (idx === -1) return null;
   if (idx === 0) return null;
   return CatalystCatList[idx - 1] as CatalystCat;
}

export function canChooseCatalystCat(cat: CatalystCat, rt: Runtime): boolean {
   const previousCat = getPreviousCatalystCat(cat);
   if (!previousCat) return true;
   const selected = rt.left.selectedCatalysts.get(previousCat);
   if (!selected) return false;
   return rt.leftStat.isCatalystActivated(selected);
}

export function hasCatalystToChoose(save: SaveGame, rt: Runtime): boolean {
   for (const [_, catalyst] of save.state.selectedCatalysts) {
      if (!rt.leftStat.isCatalystActivated(catalyst)) {
         return false;
      }
   }
   return save.state.selectedCatalysts.size < CatalystCatList.length;
}

export function getCatalystChoices(cat: CatalystCat, gs: GameState): Catalyst[] {
   return shuffle(CatalystCat[cat].candidates.slice(0), srand(gs.seed)).slice(0, CatalystPerCat);
}

export function tickCatalyst(gs: GameState, stat: RuntimeStat, runtime: Runtime): void {
   stat.catalysts.clear();
   gs.selectedCatalysts.forEach((data) => {
      stat.catalysts.set(data, { buildings: new Set(), tiles: new Set() });
   });
   gs.tiles.forEach((tileData, tile) => {
      stat.catalysts.forEach((set, catalyst) => {
         const def = Catalyst[catalyst];
         if (def.filter(tileData.type)) {
            set.buildings.add(tileData.type);
            set.tiles.add(tile);
         }
      });
   });
   gs.selectedCatalysts.forEach((catalyst, cat) => {
      const def = Catalyst[catalyst];
      const data = stat.catalysts.get(catalyst);
      if (!data) {
         return;
      }
      if (data.buildings.size >= def.amount) {
         data.tiles.forEach((tile) => {
            const rs = runtime.get(tile);
            if (rs) {
               if (def.multipliers.hp) {
                  rs.hpMultiplier.add(def.multipliers.hp, $t(L.Cat$1CatalystSource, CatalystCat[cat].name()));
               }
               if (def.multipliers.damage) {
                  rs.damageMultiplier.add(def.multipliers.damage, $t(L.Cat$1CatalystSource, CatalystCat[cat].name()));
               }
            }
         });
      }
   });
}
