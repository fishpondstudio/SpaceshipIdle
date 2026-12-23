import { forEach, keysOf, safePush } from "@project/shared/src/utils/Helper";
import { type Addon, Addons } from "./Addons";

export const AddonCraftRecipe: Partial<Record<Addon, Partial<Record<Addon, number>>>> = {
   Damage2: {
      Evasion1: 1,
      Damage1: 1,
   },
   Damage4: {
      Damage2: 1,
      Damage3: 1,
   },
   HP3: {
      HP1: 1,
      HP2: 1,
   },
   HP4: {
      HP1: 1,
      HP3: 1,
   },
   Damage6: {
      Damage5: 2,
   },
   Damage8: {
      Damage4: 1,
      Damage6: 1,
   },
   Damage9: {
      Damage2: 2,
      Damage7: 1,
   },
   Damage10: {
      Damage2: 4,
   },
} as const;

export const AddonCraftInfo: Partial<Record<Addon, Addon[]>> = {};

forEach(AddonCraftRecipe, (craftInfo, recipe) => {
   forEach(recipe, (craftFrom, amount) => {
      safePush(AddonCraftInfo, craftFrom, craftInfo);
   });
});

if (typeof window !== "undefined") {
   console.log(
      "Addons not used in any craft recipe:",
      keysOf(Addons).filter((addon) => !AddonCraftInfo[addon]),
   );
}
