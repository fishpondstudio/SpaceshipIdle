import { $t, L } from "../../utils/i18n";
import { AbilityFlag, AbilityStatDamagePct, AbilityTiming, abilityChance, abilityStat } from "./Ability";
import { AbilityRange } from "./AbilityRange";
import { DamageType, type IBuildingDefinition, type IBuildingProp } from "./BuildingProps";
import { BuildingType } from "./BuildingType";
import { DefaultCooldown } from "./Constant";
import { ProjectileFlag } from "./ProjectileFlag";

export const RailCannonBaseProps: IBuildingProp = {
   armor: [0, 0.5],
   shield: [0, 0.5],
   deflection: [0, 1],
   evasion: [0, 0],
   damagePct: 1,
   fireCooldown: DefaultCooldown,
   projectiles: 1,
   projectileSpeed: 350,
   damageType: DamageType.Kinetic,
   projectileFlag: ProjectileFlag.None,
} as const;

export const RC50: IBuildingDefinition = {
   ...RailCannonBaseProps,
   pet: () => $t(L.Fennec),
   type: BuildingType.RC,
   fireCooldown: 1.5,
   element: "Li",
};

export const RC50A: IBuildingDefinition = {
   ...RailCannonBaseProps,
   pet: () => $t(L.Culpeo),
   type: BuildingType.RC,
   damagePct: AbilityStatDamagePct,
   fireCooldown: 1.5,
   ability: {
      timing: AbilityTiming.OnHit,
      range: AbilityRange.Single,
      effect: "ReduceArmor",
      flag: AbilityFlag.None,
      value: abilityStat,
      duration: (self, level) => 2,
   },
   element: "Be",
};

export const RC50B: IBuildingDefinition = {
   ...RailCannonBaseProps,
   pet: () => $t(L.Dhole),
   type: BuildingType.RC,
   damagePct: AbilityStatDamagePct,
   fireCooldown: 1.5,
   ability: {
      timing: AbilityTiming.OnHit,
      range: AbilityRange.Single,
      effect: "ReduceShield",
      flag: AbilityFlag.None,
      value: abilityStat,
      duration: (self, level) => 2,
   },
   element: "Na",
};

export const RC100: IBuildingDefinition = {
   ...RailCannonBaseProps,
   pet: () => $t(L.Corsac),
   type: BuildingType.RC,
   damagePct: 0.75,
   fireCooldown: 1.5,
   element: "Mg",
};

export const RC100A: IBuildingDefinition = {
   ...RailCannonBaseProps,
   pet: () => $t(L.Sechuran),
   type: BuildingType.RC,
   damagePct: 0.75,
   fireCooldown: 1.5,
   ability: {
      timing: AbilityTiming.OnFire,
      range: AbilityRange.Single,
      effect: "RecoverHpOnTakingDamage2x",
      flag: AbilityFlag.None,
      value: abilityChance,
      duration: (building, level) => 1,
   },
   element: "K",
};

export const RC150: IBuildingDefinition = {
   ...RailCannonBaseProps,
   pet: () => $t(L.Grayfox),
   type: BuildingType.RC,
   fireCooldown: 1.5,
   element: "Ca",
};

export const RC150A: IBuildingDefinition = {
   ...RailCannonBaseProps,
   pet: () => $t(L.Grayfox),
   type: BuildingType.RC,
   damagePct: 0.75,
   fireCooldown: 1.5,
   ability: {
      timing: AbilityTiming.OnFire,
      range: AbilityRange.Single,
      effect: "RecoverHpOnDealingDamage10",
      flag: AbilityFlag.None,
      value: abilityChance,
      duration: (building, level) => 1,
   },
   element: "Rb",
};

export const RC150B: IBuildingDefinition = {
   ...RailCannonBaseProps,
   pet: () => $t(L.Bushdog),
   type: BuildingType.RC,
   damagePct: 0.75,
   fireCooldown: 1.5,
   ability: {
      timing: AbilityTiming.OnFire,
      range: AbilityRange.Single,
      effect: "Recover5WhenHPisBelow10",
      flag: AbilityFlag.None,
      value: (building, level) => 0,
      duration: (building, level) => 5,
   },
   element: "Sr",
};
