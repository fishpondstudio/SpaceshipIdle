import {
   hasFlag,
   keysOf,
   quadratic,
   randInt,
   randOne,
   reduceOf,
   shuffle,
   type Tile,
   tileToPoint,
} from "@project/shared/src/utils/Helper";
import { TypedEvent } from "@project/shared/src/utils/TypedEvent";
import type { IHaveXY } from "@project/shared/src/utils/Vector2";
import { $t, L } from "../../utils/i18n";
import { Config } from "../Config";
import { AbilityTiming, abilityTarget } from "../definitions/Ability";
import { Blueprints } from "../definitions/Blueprints";
import type { Building } from "../definitions/Buildings";
import { BattleTickInterval, DefaultCooldown, MaxBattleTick as MaxBattleSeconds } from "../definitions/Constant";
import { ProjectileFlag } from "../definitions/ProjectileFlag";
import { type ShipClass, ShipClassList } from "../definitions/ShipClass";
import { buildingStatusEffectKey } from "../definitions/StatusEffect";
import { GameOption } from "../GameOption";
import { GameData, GameState } from "../GameState";
import { posToTile } from "../Grid";
import { getAddonsWithinClass } from "./AddonLogic";
import { BattleStatus } from "./BattleStatus";
import { BattleType, type BattleVictoryType } from "./BattleType";
import { getBuildingName, getUnlockableBuildings } from "./BuildingLogic";
import { Projectile } from "./Projectile";
import { quantumToXP } from "./QuantumElementLogic";
import { addResource, calcSpaceshipXP } from "./ResourceLogic";
import { Runtime } from "./Runtime";
import { RuntimeFlag } from "./RuntimeFlag";
import type { RuntimeStat } from "./RuntimeStat";
import type { RuntimeTile } from "./RuntimeTile";
import { calculateAABB } from "./ShipLogic";
import { Side } from "./Side";
import { getBuildingsWithinShipClass, getMaxQuantumForShipClass } from "./TechLogic";

interface IProjectileHit {
   position: IHaveXY;
   tile: Tile;
}

export const OnWeaponFire = new TypedEvent<{ from: Tile; to: Tile }>();
export const OnProjectileHit = new TypedEvent<IProjectileHit>();
export const OnDamaged = new TypedEvent<{ tile: Tile; amount: number }>();
export const RequestTextIndicator = new TypedEvent<{ tile: Tile; text: string; tint: number }>();
// export const OnEvasion = new TypedEvent<{ tile: Tile }>();
export const RequestFloater = new TypedEvent<{ tile: Tile; amount: number }>();

export function tickProjectiles(
   side: Side,
   projectiles: Map<number, Projectile>,
   targets: GameState,
   runtime: Runtime,
): void {
   const aabb = calculateAABB(targets.tiles.keys());
   projectiles.forEach((projectile, id) => {
      const pos = projectile.position();
      const tile = posToTile(pos);
      const point = tileToPoint(tile);
      if (
         (side === Side.Right && targets.tiles.size > 0 && point.x > aabb.max.x) ||
         (side === Side.Left && targets.tiles.size > 0 && point.x < aabb.min.x)
      ) {
         projectiles.delete(id);
         return;
      }
      let target = targets.tiles.get(tile);
      if (
         hasFlag(projectile.flag, ProjectileFlag.DroneDamage) &&
         targets.tiles.has(projectile.toTile) &&
         tile !== projectile.toTile
      ) {
         target = undefined;
      }
      if (target && !projectile.hit.has(tile)) {
         const damageTarget = runtime.get(tile);
         if (!damageTarget) return;

         if (hasFlag(projectile.flag, ProjectileFlag.LaserDamage)) {
            if (hasFlag(damageTarget.props.runtimeFlag, RuntimeFlag.BlockLaser)) {
               projectiles.delete(id);
            } else {
               projectile.hit.add(tile);
            }
         } else {
            projectiles.delete(id);
         }

         const factor = projectile.hit.size > 0 ? 1 / projectile.hit.size : 1;
         const ability = projectile.ability;
         if (ability?.timing === AbilityTiming.OnHit) {
            abilityTarget(side, ability.range, tile, targets.tiles).forEach((target) => {
               const statusEffectTarget = runtime.get(target);
               if (!statusEffectTarget) return;
               statusEffectTarget.addStatusEffect(buildingStatusEffectKey(projectile.fromTile), {
                  statusEffect: ability.effect,
                  source: getBuildingName(projectile.building),
                  value: ability.value(projectile.building, projectile.level, projectile.multipliers) * factor,
                  timeLeft: ability.duration(projectile.building, projectile.level, projectile.multipliers),
                  building: projectile.building,
               });
            });
         }
         runtime.emit(OnProjectileHit, { position: pos, tile: tile });
         const damage = damageTarget.takeDamage(
            projectile.damage * factor,
            projectile.damageType,
            projectile.flag,
            projectile.building,
         );
         if (damage > 0) {
            const damageSource = runtime.get(projectile.fromTile);
            damageTarget.onTakingDamage(damage, projectile.damageType, damageSource);
            damageSource?.onDealingDamage(damage, projectile.damageType, damageTarget);
            if (projectile.critical) {
               runtime.emit(RequestTextIndicator, { tile, text: $t(L.CriticalParticle), tint: 0xe74c3c });
            }
         }
         if (damageTarget.isDead) {
            runtime.destroy(tile);
         }
      }
      projectile.time += BattleTickInterval;
   });
}

export function tickTiles(
   side: Side,
   from: GameState,
   to: GameState,
   projectiles: Map<number, Projectile>,
   stat: RuntimeStat,
   rt: Runtime,
): void {
   let lowestHp: RuntimeTile | undefined;
   let lowestHpPct: RuntimeTile | undefined;

   to.tiles.forEach((data, tile) => {
      const rs = rt.get(tile);
      if (!rs) {
         return;
      }
      if (rs.isDead) {
         return;
      }
      if (!lowestHp || rs.currentHp < lowestHp.currentHp) {
         lowestHp = rs;
      }
      if (!lowestHpPct || rs.hpPct < lowestHpPct.hpPct) {
         lowestHpPct = rs;
      }
   });

   from.tiles.forEach((data, tile) => {
      const def = Config.Buildings[data.type];
      const rs = rt.get(tile);
      if (!rs) {
         return;
      }
      if (hasFlag(rs.props.runtimeFlag, RuntimeFlag.Blackout)) {
         return;
      }
      rs.cooldown += BattleTickInterval;
      if (rs.cooldown < rs.props.fireCooldown) {
         return;
      }
      const point = tileToPoint(tile);
      let target = rs.target;
      // `target` is no longer valid, will need to re-target
      if (target && !to.tiles.has(target)) {
         rs.target = undefined;
         target = undefined;
      }
      if (hasFlag(def.projectileFlag, ProjectileFlag.DroneDamage)) {
         target = lowestHpPct?.tile;
      } else if (!target) {
         let distSqr = Number.POSITIVE_INFINITY;
         to.tiles.forEach((_, targetTile) => {
            const targetPoint = tileToPoint(targetTile);
            const dx = targetPoint.x - point.x;
            const dy = targetPoint.y - point.y;
            const newDistSqr = dx * dx + dy * dy;
            if (newDistSqr < distSqr) {
               distSqr = newDistSqr;
               target = targetTile;
            }
         });
      }
      if (target) {
         rs.cooldown = 0;
         rs.target = target;

         const xpPerFire = rs.xpPerFire;

         addResource("XP", xpPerFire, from.resources);
         if (rt.battleType === BattleType.Peace) {
            RequestFloater.emit({ tile, amount: xpPerFire });
         }

         const ability = rs.props.ability;
         if (ability?.timing === AbilityTiming.OnFire) {
            abilityTarget(side, ability.range, tile, from.tiles).forEach((target) => {
               const statusEffectTarget = rt.get(target);
               if (!statusEffectTarget) return;
               statusEffectTarget.addStatusEffect(buildingStatusEffectKey(tile), {
                  statusEffect: ability.effect,
                  source: getBuildingName(rs.data.type),
                  value: ability.value(rs.data.type, rs.data.level, rs.multipliers),
                  timeLeft: ability.duration(rs.data.type, rs.data.level, rs.multipliers),
                  building: rs.data.type,
               });
            });
         }
         rt.emit(OnWeaponFire, { from: tile, to: target });
         for (let i = 0; i < def.projectiles; i++) {
            rt.schedule(() => {
               if (!target) return;
               const [damage, critical] = rs.rollDamage();
               projectiles.set(
                  rt.id++,
                  new Projectile(
                     tile,
                     target,
                     damage,
                     data.type,
                     data.level,
                     rs.props.damageType,
                     rs.props.projectileSpeed,
                     rs.props.projectileFlag,
                     critical,
                     rs.multipliers,
                     rs.props.ability,
                     rs.projectileMag,
                  ),
               );
            }, 0.1 * i);
         }
      }
   });

   if (projectiles.size === 0) {
      stat.zeroProjectileSec += BattleTickInterval;
   } else {
      stat.zeroProjectileSec = 0;
   }
}

export function getVictoryType(battleScore: number): BattleVictoryType {
   if (battleScore >= 75) {
      return "Overwhelming";
   }
   if (battleScore >= 50) {
      return "Decisive";
   }
   if (battleScore >= 25) {
      return "Minor";
   }
   if (battleScore > 0) {
      return "Narrow";
   }
   return "Defeated";
}

export function getCooldownMultiplier(data: { type: Building }): number {
   const def = Config.Buildings[data.type];
   if ("fireCooldown" in def) {
      return def.fireCooldown / DefaultCooldown;
   }
   return 1;
}

export function damageAfterArmor(value: number): number {
   return 1 - (0.05 * value) / (1 + 0.05 * Math.abs(value));
}

export function damageAfterShield(value: number): number {
   return Math.exp(-0.025 * value);
}

export function damageAfterDeflection(value: number): number {
   return 1 - Math.tanh(0.02 * value);
}

export function evasionChance(value: number): number {
   return 1 - 1 / (1 + value);
}

export function evasionEffectiveMultiplier(value: number): number {
   return 1 + value;
}

export function generateShip(shipClass: ShipClass, baseElementLevel: number, random: () => number): GameState {
   const ship = new GameState();
   ship.blueprint = randOne(keysOf(Blueprints), random);
   const design = Blueprints[ship.blueprint].blueprint[shipClass];
   const buildings = getBuildingsWithinShipClass(shipClass);
   const difficulty = baseElementLevel + ShipClassList.indexOf(shipClass);
   for (const tile of design) {
      const building = randOne(buildings, random);
      ship.tiles.set(tile, {
         type: building,
         level: 1,
      });
      ship.elements.set(Config.Buildings[building].element, { amount: 0, hp: difficulty, damage: difficulty });
   }
   const quantum = getMaxQuantumForShipClass(shipClass, ship);
   const xp = quantumToXP(quantum) * (0.75 + random() * 0.5);
   while (calcSpaceshipXP(ship) < xp) {
      ship.tiles.forEach((data) => {
         ++data.level;
      });
   }
   const addons = getAddonsWithinClass(shipClass, ship.blueprint);
   shuffle(Array.from(ship.tiles.keys()), random).forEach((tile) => {
      const addon = addons.pop();
      if (addon) {
         ship.addons.set(addon, { tile, amount: 1 + randInt(difficulty, difficulty * 5, random) });
      }
   });
   return ship;
}

export function generateMatchmakingShip(
   shipClass: ShipClass,
   averageLevel: number,
   targetScore: number,
   targetHp: number,
   targetDps: number,
   victoryRate: number,
   random: () => number,
): GameState {
   const ship = new GameState();
   ship.blueprint = randOne(keysOf(Blueprints), random);
   const design = Blueprints[ship.blueprint].blueprint[shipClass];
   const buildings = getBuildingsWithinShipClass(shipClass);
   const factor = 1 + quadratic((victoryRate - 0.5) * 2) * 0.2;
   console.log(`generateMatchmakingShip: factor = ${factor}`);
   targetScore *= factor;
   targetHp *= factor;
   targetDps *= factor;

   for (const tile of design) {
      const building = randOne(buildings, random);
      ship.tiles.set(tile, {
         type: building,
         level: averageLevel,
      });
      ship.elements.set(Config.Buildings[building].element, { amount: 0, hp: 0, damage: 0 });
   }

   const addons = getAddonsWithinClass(shipClass, ship.blueprint);
   const targetAddonAmount = Math.max(1, ShipClassList.indexOf(shipClass) ** 2);
   shuffle(Array.from(ship.tiles.keys()), random).forEach((tile) => {
      const addon = addons.pop();
      if (addon && targetAddonAmount > 0) {
         ship.addons.set(addon, { tile, amount: targetAddonAmount });
      }
   });

   while (true) {
      const [_, hp, dps] = calcShipScore(ship);
      let breakLoop = true;
      if (hp < targetHp) {
         ship.elements.forEach((data, element) => {
            ++data.hp;
         });
         breakLoop = false;
      }
      if (dps < targetDps) {
         ship.elements.forEach((data, element) => {
            ++data.damage;
         });
         breakLoop = false;
      }
      if (breakLoop) {
         break;
      }
   }

   while (true) {
      const [score, _hp, _dps] = calcShipScore(ship);
      if (score > targetScore) {
         ship.tiles.forEach((data, _tile) => {
            --data.level;
         });
      } else {
         break;
      }
   }

   return ship;
}

export function simulateBattle(ship: GameState, reference: GameState): Runtime {
   const me = structuredClone(ship);
   me.resources.clear();
   const enemy = structuredClone(reference);
   enemy.resources.clear();

   const rt = new Runtime({ state: me, options: new GameOption(), data: new GameData() }, enemy);
   rt.battleType = BattleType.Battle;
   rt.battleInfo = { silent: true };
   const speed = { speed: 1 };
   while (rt.battleStatus === BattleStatus.InProgress && rt.battleSeconds <= MaxBattleSeconds) {
      rt.tick(BattleTickInterval, speed);
   }
   if (rt.battleSeconds >= MaxBattleSeconds) {
      console.log(`${ship.name} (${ship.id}) vs ${reference.name} (${reference.id}): ${rt.battleSeconds}s`);
   }
   return rt;
}

const CalcShipScoreTicks = 100;

export function calcShipScore(ship: GameState): [number, number, number, Runtime] {
   const me = structuredClone(ship);
   me.resources.clear();

   const enemy = new GameState();
   const buildings = getUnlockableBuildings();
   Blueprints.Odyssey.blueprint.Corvette.forEach((tile, idx) => {
      enemy.tiles.set(tile, { type: buildings[idx % buildings.length], level: Number.POSITIVE_INFINITY });
   });

   const rt = new Runtime({ state: me, options: new GameOption(), data: new GameData() }, enemy);
   rt.markWreckage(rt.right.tiles.keys());
   rt.battleType = BattleType.Battle;
   rt.battleInfo = { silent: true, noSuddenDeath: true };
   const speed = { speed: 1 };
   for (let i = 0; i < CalcShipScoreTicks / BattleTickInterval; i++) {
      rt.tick(BattleTickInterval, speed);
   }
   const dps = reduceOf(rt.rightStat.averageRawDamage(CalcShipScoreTicks / 2), (prev, k, v) => prev + v, 0);

   // 68.9%
   // rt.left.tiles.forEach((data, tile) => {
   //    const rs = rt.get(tile);
   //    if (rs) {
   //       rs.takeDamage(1, DamageType.Kinetic, ProjectileFlag.None, null);
   //       rs.takeDamage(1, DamageType.Explosive, ProjectileFlag.None, null);
   //       rs.takeDamage(1, DamageType.Energy, ProjectileFlag.None, null);
   //    }
   // });
   // rt.tick(BattleTickInterval, speed);
   // const actualToRaw =
   //    reduceOf(rt.leftStat.actualDamage, (prev, k, v) => prev + v, 0) /
   //    reduceOf(rt.leftStat.rawDamage, (prev, k, v) => prev + v, 0);

   // 69.54%
   // let i = 1;
   // while (rt.left.tiles.size > 0) {
   //    rt.tick(BattleTickInterval, speed);
   //    rt.left.tiles.forEach((data, tile) => {
   //       const rs = rt.get(tile);
   //       if (rs) {
   //          rs.takeDamage(i * BattleTickInterval, DamageType.Kinetic, ProjectileFlag.None, null);
   //          rs.takeDamage(i * BattleTickInterval, DamageType.Explosive, ProjectileFlag.None, null);
   //          rs.takeDamage(i * BattleTickInterval, DamageType.Energy, ProjectileFlag.None, null);
   //       }
   //    });
   //    ++i;
   // }
   // const hp = reduceOf(rt.leftStat.rawDamage, (prev, k, v) => prev + v, 0);

   // 69.35%
   rt.leftStat.tabulate(rt.left, rt);
   const hp = rt.leftStat.effectiveMaxHp;
   // const hp = rt.leftStat.maxHp;
   return [Math.sqrt((hp / 10) * dps), hp / 10, dps, rt];
}

// const data: number[][] = Array(100);
// console.log(data);
// for (let i = 0; i < 100; i++) {
//    data[i] = [round(damageAfterArmor(i), 4), round(damageAfterShield(i), 4), round(damageAfterDeflection(i), 4)];
// }
// console.table(data);
