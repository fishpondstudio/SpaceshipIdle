import {
   clamp,
   formatNumber,
   formatPercent,
   hasFlag,
   setFlag,
   type Tile,
   type ValueOf,
} from "@project/shared/src/utils/Helper";
import { $t, L } from "../../utils/i18n";
import { Config } from "../Config";
import { MaxTile } from "../Grid";
import { RuntimeFlag } from "../logic/RuntimeFlag";
import type { IRuntimeEffect, RuntimeTile } from "../logic/RuntimeTile";
import { abilityTarget } from "./Ability";
import { AbilityRange } from "./AbilityRange";
import { DamageType } from "./BuildingProps";
import { BuildingType } from "./BuildingType";
import { ProjectileFlag } from "./ProjectileFlag";

export const StatusEffectFlag = {
   None: 0,
   Positive: 1 << 0,
   Negative: 1 << 1,
} as const;

export type StatusEffectFlag = ValueOf<typeof StatusEffectFlag>;

export const StatusEffectType = {
   Mechanical: 0,
   Electrical: 1,
   Chemical: 2,
} as const;

export type StatusEffectType = ValueOf<typeof StatusEffectType>;

export interface IStatusEffect {
   name: () => string;
   desc: (value: number) => string;
   flag: StatusEffectFlag;
   type: StatusEffectType;
   onAdded?: (value: number, rs: RuntimeTile) => void;
   onTick?: (se: IRuntimeEffect, rs: RuntimeTile) => void;
   onDestroyed?: (value: number, rs: RuntimeTile) => void;
   onDealingDamage?: (
      value: number,
      damage: number,
      damageType: DamageType,
      damageSource: RuntimeTile,
      damageTarget: RuntimeTile,
   ) => void;
   onTakingDamage?: (
      value: number,
      damage: number,
      damageType: DamageType,
      damageSource: RuntimeTile | undefined,
      damageTarget: RuntimeTile,
   ) => void;
}

export const StatusEffects = {
   TickExplosiveDamage: {
      name: () => $t(L.TickExplosiveDamage),
      desc: (value) => $t(L.TickExplosiveDamageDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Chemical,
      onTick: (se, rs) => {
         rs.takeDamage(se.value, DamageType.Explosive, ProjectileFlag.None, se.building);
      },
   },
   TickEnergyDamage: {
      name: () => $t(L.TickEnergyDamage),
      desc: (value) => $t(L.TickEnergyDamageDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Chemical,
      onTick: (se, rs) => {
         rs.takeDamage(se.value, DamageType.Energy, ProjectileFlag.None, se.building);
      },
   },
   TickKineticDamage: {
      name: () => $t(L.TickKineticDamage),
      desc: (value) => $t(L.TickKineticDamageDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.takeDamage(se.value, DamageType.Kinetic, ProjectileFlag.None, se.building);
      },
   },
   RecoverHp: {
      name: () => $t(L.RecoverHp),
      desc: (value) => $t(L.RecoverHpDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.recoverHp(se.value);
      },
   },
   ReduceArmor: {
      name: () => $t(L.ReduceArmor),
      desc: (value) => $t(L.ReduceArmorDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.armor = clamp(rs.props.armor - se.value, 0, Number.POSITIVE_INFINITY);
      },
   },
   ReduceDeflection: {
      name: () => $t(L.ReduceDeflection),
      desc: (value) => $t(L.ReduceDeflectionDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.deflection = clamp(rs.props.deflection - se.value, 0, Number.POSITIVE_INFINITY);
      },
   },
   ReduceArmorAndShield: {
      name: () => $t(L.ReduceArmorAndShield),
      desc: (value) => $t(L.ReduceArmorAndShieldDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.armor = clamp(rs.props.armor - se.value, 0, Number.POSITIVE_INFINITY);
         rs.props.shield = clamp(rs.props.shield - se.value, 0, Number.POSITIVE_INFINITY);
      },
   },
   ReduceArmorAndDeflection: {
      name: () => $t(L.ReduceArmorAndDeflection),
      desc: (value) => $t(L.ReduceArmorAndDeflectionDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.armor = clamp(rs.props.armor - se.value, 0, Number.POSITIVE_INFINITY);
         rs.props.deflection = clamp(rs.props.deflection - se.value, 0, Number.POSITIVE_INFINITY);
      },
   },
   IncreaseArmor: {
      name: () => $t(L.IncreaseArmor),
      desc: (value) => $t(L.IncreaseArmorDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.armor = clamp(rs.props.armor + se.value, 0, Number.POSITIVE_INFINITY);
      },
   },
   IncreaseDeflection: {
      name: () => $t(L.IncreaseDeflection),
      desc: (value) => $t(L.IncreaseDeflectionDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.deflection = clamp(rs.props.deflection + se.value, 0, Number.POSITIVE_INFINITY);
      },
   },
   ReduceShield: {
      name: () => $t(L.ReduceShield),
      desc: (value) => $t(L.ReduceShieldDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.shield = clamp(rs.props.shield - se.value, 0, Number.POSITIVE_INFINITY);
      },
   },
   IncreaseShield: {
      name: () => $t(L.IncreaseShield),
      desc: (value) => $t(L.IncreaseShieldDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.shield = clamp(rs.props.shield + se.value, 0, Number.POSITIVE_INFINITY);
      },
   },
   IncreaseEvasion: {
      name: () => $t(L.IncreaseEvasion),
      desc: (value) => $t(L.IncreaseEvasionDesc$1, value),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.evasion = clamp(rs.props.evasion + se.value, 0, 1);
      },
   },
   CriticalDamage2: {
      name: () => $t(L.CriticalDamage2),
      desc: (value) => $t(L.CriticalDamage2Desc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         rs.criticalDamages.push({ chance: se.value, multiplier: 2 });
      },
   },
   LifeSteal: {
      name: () => $t(L.LifeSteal),
      desc: (value) => $t(L.LifeStealDesc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onDealingDamage: (value, damage, damageType, damageSource, damageTarget) => {
         damageSource.recoverHp(damage * value);
      },
   },
   DamageControl: {
      name: () => $t(L.DamageControl),
      desc: (value) => $t(L.DamageControlDesc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.recoverHp(Math.floor(rs.damageTaken / rs.props.hp / 0.1) * se.value * rs.props.hp);
      },
   },
   IncreaseMaxHp: {
      name: () => $t(L.IncreaseMaxHp),
      desc: (value) => $t(L.IncreaseMaxHpDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.hp += se.value;
      },
   },
   ReduceDamage: {
      name: () => $t(L.ReduceDamage),
      desc: (value) => $t(L.ReduceDamageDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.damagePerProjectile = clamp(
            rs.props.damagePerProjectile - se.value / rs.props.projectiles,
            0,
            Number.POSITIVE_INFINITY,
         );
      },
   },
   IncreaseFireCooldown: {
      name: () => $t(L.IncreaseFireCooldown),
      desc: (value) => $t(L.IncreaseFireCooldownDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.fireCooldown += se.value;
      },
   },
   ReflectDamage: {
      name: () => $t(L.ReflectDamage),
      desc: (value) => $t(L.ReflectDamageDesc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTakingDamage: (value, damage, damageType, damageSource, damageTarget) => {
         damageSource?.takeDamage(damage * value, damageType, ProjectileFlag.None, damageTarget.data.type);
      },
   },
   RecoverHpOnTakingDamage2x: {
      name: () => $t(L.RecoverHpOnTakingDamage2x),
      desc: (value) => $t(L.RecoverHpOnTakingDamage2xDesc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTakingDamage: (value, damage, damageType, damageSource, damageTarget) => {
         if (damageTarget.runtime.random() < value) {
            damageTarget.recoverHp(damage * 2);
         }
      },
   },
   RecoverHpOnDealingDamage10: {
      name: () => $t(L.RecoverHpOnDealingDamage10),
      desc: (value) => $t(L.RecoverHpOnDealingDamage10Desc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onDealingDamage: (value, damage, damageType, damageSource, damageTarget) => {
         if (damageSource.runtime.random() < value) {
            damageSource.recoverHp(damageSource.props.hp * 0.1);
         }
      },
   },
   IncreaseMaxHpPct: {
      name: () => $t(L.IncreaseMaxHpPct),
      desc: (value) => $t(L.IncreaseMaxHpPctDesc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         rs.props.hp *= 1 + se.value;
      },
   },
   IncreaseDamagePct: {
      name: () => $t(L.DamageBoost),
      desc: (value) => $t(L.DamageBoostDesc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         rs.props.damagePerProjectile *= 1 + se.value;
      },
   },
   NullifyBuff: {
      name: () => $t(L.NullifyBuff),
      desc: (value) => $t(L.NullifyBuffDesc),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         for (const [tile, re] of rs.statusEffects) {
            if (
               re.statusEffect !== se.statusEffect &&
               hasFlag(StatusEffects[re.statusEffect].flag, StatusEffectFlag.Positive)
            ) {
               rs.statusEffects.delete(tile);
            }
         }
      },
   },
   PurifyDebuff: {
      name: () => $t(L.PurifyDebuff),
      desc: (value) => $t(L.PurifyDebuffDesc),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         for (const [tile, re] of rs.statusEffects) {
            if (
               re.statusEffect !== se.statusEffect &&
               hasFlag(StatusEffects[re.statusEffect].flag, StatusEffectFlag.Negative)
            ) {
               rs.statusEffects.delete(tile);
            }
         }
      },
   },
   IncreaseMaxHpAutoCannonCluster: {
      name: () => $t(L.IncreaseMaxHpAutoCannonCluster),
      desc: (value) => $t(L.IncreaseMaxHpAutoCannonClusterDesc$1, formatPercent(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         let count = 0;
         abilityTarget(rs.side, AbilityRange.Adjacent, rs.tile, rs.runtime.tiles).forEach((tile) => {
            const building = rs.runtime.tiles.get(tile)?.data.type;
            if (building && Config.Buildings[building].type === BuildingType.AC) {
               ++count;
            }
         });
         rs.props.hp *= 1 + 0.1 * count;
      },
   },
   Blackout: {
      name: () => $t(L.EMPBlackout),
      desc: (value) => $t(L.EMPBlackoutDesc),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         rs.props.runtimeFlag = setFlag(rs.props.runtimeFlag, RuntimeFlag.Blackout);
      },
   },
   Wreckage: {
      name: () => $t(L.Wreckage),
      desc: (value) => $t(L.WreckageDesc),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         rs.props.runtimeFlag = setFlag(rs.props.runtimeFlag, RuntimeFlag.Blackout);
      },
   },
   LaserBlocker: {
      name: () => $t(L.LaserBlocker),
      desc: (value) => $t(L.LaserBlockerDesc),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         rs.props.runtimeFlag = setFlag(rs.props.runtimeFlag, RuntimeFlag.BlockLaser);
      },
   },
   KineticImmune: {
      name: () => $t(L.KineticImmune),
      desc: (value) => $t(L.KineticImmuneDesc),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         rs.props.runtimeFlag = setFlag(rs.props.runtimeFlag, RuntimeFlag.KineticImmune);
      },
   },
   IgnoreEvasion: {
      name: () => $t(L.IgnoreEvasion),
      desc: (value) => $t(L.IgnoreEvasionDesc),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         rs.props.projectileFlag = setFlag(rs.props.projectileFlag, ProjectileFlag.NoEvasion);
      },
   },
   Recover5WhenHPisBelow10: {
      name: () => $t(L.FailsafeReover5),
      desc: (value) => $t(L.FailsafeReover5Desc),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onTick: (se, rs) => {
         if (rs.damageTaken >= rs.props.hp * 0.9) {
            rs.recoverHp(rs.props.hp * 0.05);
         }
      },
   },
   LastStandRegen: {
      name: () => $t(L.LastStandRegen),
      desc: (value) => $t(L.LastStandRegenDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Positive,
      type: StatusEffectType.Electrical,
      onDestroyed: (value, rs) => {
         const parent = rs.parent;
         if (!parent) return;
         abilityTarget(rs.side, AbilityRange.Adjacent, rs.tile, parent.tiles).forEach((tile) => {
            if (tile === rs.tile) return;
            rs.runtime.get(tile)?.recoverHp(value);
         });
      },
   },
   ReduceMaxHp: {
      name: () => $t(L.ReduceMaxHp),
      desc: (value) => $t(L.ReduceMaxHpDesc$1, formatNumber(value)),
      flag: StatusEffectFlag.Negative,
      type: StatusEffectType.Mechanical,
      onTick: (se, rs) => {
         rs.props.hp -= se.value;
      },
   },
} as const satisfies Record<string, IStatusEffect>;

export function statusEffectOf(key: StatusEffect): IStatusEffect {
   return StatusEffects[key];
}

export function buildingStatusEffectKey(tile: Tile): number {
   if (tile > MaxTile) {
      console.error(`Tile: ${tile} is out of range. Max: ${MaxTile}`);
   }
   return (tile << 1) | 1;
}

export function addonStatusEffectKey(tile: Tile): number {
   if (tile > MaxTile) {
      console.error(`Tile: ${tile} is out of range. Max: ${MaxTile}`);
   }
   return (tile << 1) | 0;
}

export type StatusEffect = keyof typeof StatusEffects;
