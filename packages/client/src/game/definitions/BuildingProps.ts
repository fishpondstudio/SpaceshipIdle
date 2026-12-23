import type { ValueOf } from "@project/shared/src/utils/Helper";
import { $t, L } from "../../utils/i18n";
import type { ElementSymbol } from "../PeriodicTable";
import type { Ability } from "./Ability";
import type { BuildingType } from "./BuildingType";
import type { ProjectileFlag } from "./ProjectileFlag";

export type DamageType = ValueOf<typeof DamageType>;
export const DamageType = {
   Kinetic: 0,
   Explosive: 1,
   Energy: 2,
} as const;

export interface IBuildingDefinition extends IBuildingProp {
   pet: () => string;
   type: BuildingType;
   element: ElementSymbol;
}

export interface IBuildingProp {
   armor: Property;
   shield: Property;
   deflection: Property;
   evasion: Property;
   damagePct: number;
   fireCooldown: number;
   projectiles: number;
   projectileSpeed: number;
   damageType: DamageType;
   projectileFlag: ProjectileFlag;
   ability?: Ability;
}

export const DamageTypeLabel: Record<DamageType, () => string> = {
   [DamageType.Kinetic]: () => $t(L.Kinetic),
   [DamageType.Explosive]: () => $t(L.Explosive),
   [DamageType.Energy]: () => $t(L.Energy),
};

export type Property = [number, number];

export type BuildingProp = {
   [P in keyof IBuildingProp]: IBuildingProp[P] extends Property ? number : IBuildingProp[P];
};
