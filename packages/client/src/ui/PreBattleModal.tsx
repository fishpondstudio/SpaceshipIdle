import { Progress } from "@mantine/core";
import { useForceUpdate } from "@mantine/hooks";
import { formatNumber, formatPercent } from "@project/shared/src/utils/Helper";
import type React from "react";
import { useMemo } from "react";
import { GameStateUpdated } from "../game/Events";
import { type GameState, hashGameState } from "../game/GameState";
import type { BattleInfo } from "../game/logic/BattleInfo";
import { calcShipScore } from "../game/logic/BattleLogic";
import { BattleType } from "../game/logic/BattleType";
import { findPlanet } from "../game/logic/GalaxyLogic";
import { getWarmongerPenalty } from "../game/logic/PeaceTreatyLogic";
import { addStat, canSpendResource, trySpendResource } from "../game/logic/ResourceLogic";
import { Runtime } from "../game/logic/Runtime";
import { Side } from "../game/logic/Side";
import { ShipImageComp } from "../game/ShipImageComp";
import { ShipScene } from "../scenes/ShipScene";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { hideSidebar } from "./common/SidebarManager";
import { DeclareWarCostComp } from "./components/DeclareWarCostComp";
import { FloatingTip } from "./components/FloatingTip";
import { hideLoading, showLoading } from "./components/LoadingComp";
import { ResourceListComp } from "./components/ResourceListComp";
import { MatchmakingShipComp } from "./MatchmakingShipComp";
import { playSound } from "./Sound";

export function PreBattleModal({ enemy, info }: { enemy: GameState; info: BattleInfo }): React.ReactNode {
   const forceUpdate = useForceUpdate();
   const modal = useModal();
   const [score, hp, dps] = useMemo(() => calcShipScore(G.save.state), []);
   let enemyScore = 0;
   let enemyHp = 0;
   let enemyDps = 0;
   [enemyScore, enemyHp, enemyDps] = useMemo(
      () => (info.hideEnemyInfo ? [0, 0, 0] : calcShipScore(enemy)),
      [enemy, info.hideEnemyInfo],
   );
   return (
      <ModalComp size="lg">
         <div className="m10">
            <div className="row">
               <div className="f1">
                  <ShipHeaderComp gs={G.save.state} side={Side.Left} info={{}} />
               </div>
               <div className="f1">
                  <ShipHeaderComp gs={enemy} side={Side.Right} info={info} forceUpdate={forceUpdate} />
               </div>
            </div>
            <div className="h10" />
            <ShipStatComp left={hp} right={enemyHp} icon="security" tooltip={$t(L.MatchmakingDefense)} />
            <ShipStatComp left={dps} right={enemyDps} icon="swords" tooltip={$t(L.MatchmakingAttack)} />
            <ShipStatComp left={score} right={enemyScore} icon="cards_star" tooltip={$t(L.MatchmakingScore)} />
            <div className="h10" />
            <div className="row">
               <button
                  className="btn w100 py5"
                  onClick={() => {
                     modal.close();
                  }}
               >
                  {$t(L.Decline)}
               </button>

               <button
                  className="btn filled w100"
                  disabled={
                     !canSpendResource("VictoryPoint", getWarmongerPenalty(G.save.state), G.save.state.resources)
                  }
                  onClick={() => {
                     if (!trySpendResource("VictoryPoint", getWarmongerPenalty(G.save.state), G.save.state.resources)) {
                        playSound("error");
                        return;
                     }

                     showLoading();

                     const me = structuredClone(G.save.state);
                     me.resources.clear();
                     enemy.resources.clear();

                     G.save.data.battledShips.add(hashGameState(enemy));

                     G.speed = 0;
                     G.runtime = new Runtime({ state: me, options: G.save.options, data: G.save.data }, enemy);
                     G.runtime.battleType = BattleType.Battle;
                     G.runtime.battleInfo = info;

                     G.scene.loadScene(ShipScene).requestFocus();

                     if (!info.noWarmongerPenalty) {
                        addStat("Warmonger", 1, G.save.state.stats);
                     }

                     if (info.backstabberPenalty) {
                        addStat("Backstabber", 1, G.save.state.stats);
                     }

                     hideSidebar();
                     modal.close();
                     GameStateUpdated.emit();
                     setTimeout(() => {
                        G.speed = 1;
                        hideLoading();
                        GameStateUpdated.emit();
                     }, 1000);
                  }}
               >
                  <FloatingTip
                     w={300}
                     label={() => (
                        <DeclareWarCostComp
                           planet={info.planetId ? findPlanet(info.planetId, G.save.data.galaxy) : undefined}
                        />
                     )}
                  >
                     <div className="row g5 py5">
                        <div className="mi">swords</div>
                        <div>{$t(L.StartBattle)}</div>
                     </div>
                  </FloatingTip>
               </button>
            </div>
         </div>
      </ModalComp>
   );
}

function ShipStatComp({
   left,
   right,
   icon,
   tooltip,
}: {
   left: number;
   right: number;
   icon: string;
   tooltip: React.ReactNode;
}): React.ReactNode {
   const max = Math.max(left, right);
   const min = Math.min(left, right);
   return (
      <>
         <div className="row">
            <div className="f1">
               <Progress color="green" size="lg" value={(100 * left) / max} />
            </div>
            <FloatingTip label={() => tooltip}>
               <div className="row g0" style={{ fontSize: "2.8rem", width: "5rem" }}>
                  <div
                     style={{ visibility: right > 0 && left >= right ? "visible" : "hidden" }}
                     className="mi text-green"
                  >
                     arrow_left
                  </div>
                  <div className="mi">{icon}</div>
                  <div
                     style={{ visibility: right > 0 && left <= right ? "visible" : "hidden" }}
                     className="mi text-red"
                  >
                     arrow_right
                  </div>
               </div>
            </FloatingTip>
            <div className="f1">
               <Progress color="red" size="lg" value={(100 * right) / max} />
            </div>
         </div>
         <div className="row" style={{ marginTop: "-0.5rem" }}>
            <div className="row f1">
               <div className="f1">{formatNumber(left)}</div>
               <div className="text-green text-sm">
                  {right > 0 && left - min > 0
                     ? `+${formatNumber(left - min)} (${formatPercent((left - min) / max)})`
                     : ""}
               </div>
            </div>
            <div style={{ width: "5rem" }} />
            <div className="row f1">
               <div className="f1 text-red text-sm">
                  {right > 0 && right - min > 0
                     ? `+${formatNumber(right - min)} (${formatPercent((right - min) / max)})`
                     : ""}
               </div>
               <div>{right > 0 ? formatNumber(right) : "??"}</div>
            </div>
         </div>
      </>
   );
}

function ShipHeaderComp({
   gs,
   side,
   info,
   forceUpdate,
}: {
   gs: GameState;
   side: Side;
   info: BattleInfo;
   forceUpdate?: () => void;
}): React.ReactNode {
   return (
      <>
         <FloatingTip w={300} label={() => <MatchmakingShipComp ship={gs} />} disabled={info.hideEnemyInfo}>
            {side === Side.Left ? (
               <div className="text-xl row">
                  {$t(L.SpaceshipPrefix$1, gs.name)}
                  <div className="mi text-space">info</div>
                  <div className="f1" />
               </div>
            ) : (
               <div className="text-xl row">
                  <div className="f1" />
                  <div className="mi text-space">info</div>
                  {$t(L.SpaceshipPrefix$1, gs.name)}
               </div>
            )}
         </FloatingTip>
         <div className="h5" />
         {info.hideEnemyInfo ? (
            <div
               style={{
                  objectFit: "contain",
                  padding: "0.5rem",
                  aspectRatio: "4/3",
                  border: "1px solid var(--mantine-color-default-border)",
                  borderRadius: "var(--mantine-radius-sm)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
               }}
            >
               <button
                  className="btn"
                  disabled={!canSpendResource("VictoryPoint", 1, G.save.state.resources)}
                  onClick={() => {
                     if (!trySpendResource("VictoryPoint", 1, G.save.state.resources)) {
                        playSound("error");
                        return;
                     }

                     info.hideEnemyInfo = false;

                     if (info.planetId) {
                        const planet = findPlanet(info.planetId, G.save.data.galaxy);
                        if (planet) {
                           planet.revealed = true;
                        }
                     }

                     forceUpdate?.();
                     GameStateUpdated.emit();
                  }}
               >
                  <FloatingTip
                     w={300}
                     label={() => (
                        <>
                           <div>{$t(L.GatherIntelligenceTooltip)}</div>
                           <div className="h5" />
                           <div className="flex-table mx-10">
                              <ResourceListComp res={{ VictoryPoint: -1 }} />
                           </div>
                        </>
                     )}
                  >
                     <div className="row g5 px10 py5">
                        <div className="mi">visibility</div>
                        <div>{$t(L.GatherIntelligence)}</div>
                     </div>
                  </FloatingTip>
               </button>
            </div>
         ) : (
            <ShipImageComp
               ship={gs}
               side={side}
               style={{
                  objectFit: "contain",
                  padding: "0.5rem",
                  aspectRatio: "4/3",
                  border: "1px solid var(--mantine-color-default-border)",
                  borderRadius: "var(--mantine-radius-sm)",
               }}
            />
         )}
      </>
   );
}
