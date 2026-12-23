import { getGradient, useMantineTheme } from "@mantine/core";
import { capitalize, divide, enumOf, formatNumber, iSumOf, resolveIn } from "@project/shared/src/utils/Helper";
import { Generator } from "@project/shared/src/utils/NameGen";
import { Config } from "../game/Config";
import { MatchmakingMinimumQuantum, MatchmakingMinimumXP } from "../game/definitions/Constant";
import { ShipClass } from "../game/definitions/ShipClass";
import { GameStateUpdated } from "../game/Events";
import { showError } from "../game/logic/AlertLogic";
import { calcShipScore, generateMatchmakingShip, simulateBattle } from "../game/logic/BattleLogic";
import { BattleStatus } from "../game/logic/BattleStatus";
import { getWarmongerPenalty } from "../game/logic/PeaceTreatyLogic";
import { getUsedQuantum } from "../game/logic/QuantumElementLogic";
import { calcSpaceshipXP, canSpendResource, getStat } from "../game/logic/ResourceLogic";
import { getShipClass } from "../game/logic/TechLogic";
import { G } from "../utils/Global";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { showPanel } from "./common/ShowPanel";
import { DeclareWarCostComp } from "./components/DeclareWarCostComp";
import { FloatingTip } from "./components/FloatingTip";
import { hideLoading, showLoading } from "./components/LoadingComp";
import { html } from "./components/RenderHTMLComp";
import { TextureComp } from "./components/TextureComp";
import { PreBattleModal } from "./PreBattleModal";
import { PrestigeModal } from "./PrestigeModal";
import { PrestigeReason } from "./PrestigeReason";
import { playSound } from "./Sound";

export function MatchmakingModal(): React.ReactNode {
   refreshOnTypedEvent(GameStateUpdated);
   const modal = useModal();
   const theme = useMantineTheme();
   const usedQuantum = getUsedQuantum(G.save.state);
   const xp = calcSpaceshipXP(G.save.state);
   return (
      <ModalComp size="sm">
         <div className="m10">
            <div
               className="p10 mb10 col cc"
               style={{
                  position: "relative",
                  color: "#fff",
                  borderRadius: "0.5rem",
                  background: getGradient({ deg: 180, from: "space.5", to: "space.9" }, theme),
               }}
            >
               <div
                  className="mi pointer"
                  style={{ position: "absolute", top: "0.5rem", right: "0.5rem" }}
                  onClick={modal.close}
               >
                  close
               </div>
               <div className="mi" style={{ fontSize: "12.8rem" }}>
                  trophy
               </div>
               <div style={{ fontSize: "2.4rem" }}>
                  {$t(L.$1ClassLeague, ShipClass[getShipClass(G.save.state)].name())}
               </div>
            </div>
            <div className="panel mb10 p0">
               <div className="m10">
                  <FloatingTip
                     label={() => html($t(L.QualifierBattleQuantumRequirementHTML$1, MatchmakingMinimumQuantum))}
                  >
                     <div className="row g5">
                        <TextureComp name={Config.Resources.Quantum.texture} />
                        <div>{$t(L.Quantum)}</div>
                        <div className="f1"></div>
                        <div>
                           {usedQuantum}/{MatchmakingMinimumQuantum}
                        </div>
                        {usedQuantum >= MatchmakingMinimumQuantum ? (
                           <div className="mi sm text-green">check_circle</div>
                        ) : (
                           <div className="mi sm text-red">cancel</div>
                        )}
                     </div>
                  </FloatingTip>
                  <FloatingTip
                     label={() => html($t(L.QualifierBattleXPRequirementHTML$1, formatNumber(MatchmakingMinimumXP)))}
                  >
                     <div className="row g5">
                        <TextureComp name={Config.Resources.XP.texture} />
                        <div>{$t(L.SpaceshipXP)}</div>
                        <div className="f1"></div>
                        <div>
                           {formatNumber(xp)}/{formatNumber(MatchmakingMinimumXP)}
                        </div>

                        {xp >= MatchmakingMinimumXP ? (
                           <div className="mi sm text-green">check_circle</div>
                        ) : (
                           <div className="mi sm text-red">cancel</div>
                        )}
                     </div>
                  </FloatingTip>
                  <FloatingTip label={() => <DeclareWarCostComp />}>
                     <div className="row g5">
                        <TextureComp name={Config.Resources.VictoryPoint.texture} />
                        <div>{$t(L.VictoryPoint)}</div>
                        <div className="f1"></div>
                        <div>{formatNumber(getWarmongerPenalty(G.save.state))}</div>
                        {canSpendResource("VictoryPoint", getWarmongerPenalty(G.save.state), G.save.state.resources) ? (
                           <div className="mi sm text-green">check_circle</div>
                        ) : (
                           <div className="mi sm text-red">cancel</div>
                        )}
                     </div>
                  </FloatingTip>
               </div>
            </div>
            <button
               disabled={
                  xp < MatchmakingMinimumXP ||
                  usedQuantum < MatchmakingMinimumQuantum ||
                  !canSpendResource("VictoryPoint", getWarmongerPenalty(G.save.state), G.save.state.resources)
               }
               className="btn filled w100 py5 px10 text-lg"
               onClick={async () => {
                  try {
                     showLoading();
                     const [score, hp, dps] = calcShipScore(G.save.state);
                     const victory = getStat("Victory", G.save.state.stats);
                     const defeat = getStat("Defeat", G.save.state.stats);
                     const victoryRate = divide(victory, victory + defeat);
                     const level = Math.ceil(
                        iSumOf(G.save.state.tiles, ([_, data]) => data.level) / G.save.state.tiles.size,
                     );
                     const shipClass = getShipClass(G.save.state);
                     const ship = generateMatchmakingShip(shipClass, level, score, hp, dps, victoryRate, Math.random);
                     ship.name = capitalize(new Generator("ssV").toString());
                     console.log("Matchmaking: generate enemy ship", ship);
                     await resolveIn(1, null);

                     if (import.meta.env.DEV) {
                        const rt = simulateBattle(G.save.state, ship);
                        console.log(`Battle with ${ship} result: ${enumOf(BattleStatus, rt.battleStatus)}`);
                     }

                     playSound("bling");
                     hideLoading();
                     showPanel(
                        PreBattleModal,
                        { enemy: ship, info: { hideEnemyInfo: true } },
                        { dismissible: true, replace: modal.id },
                     );
                  } catch (e) {
                     playSound("error");
                     hideLoading();
                     console.error(e);
                     showError(String(e));
                  }
               }}
            >
               {$t(L.FindOpponent)}
            </button>
            <div className="h10" />
            <button
               className="btn w100 p5 row text-lg"
               onClick={() => {
                  showPanel(PrestigeModal, { reason: PrestigeReason.None }, { dismissible: true, replace: modal.id });
               }}
            >
               {$t(L.Prestige)}
            </button>
         </div>
      </ModalComp>
   );
}
