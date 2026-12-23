import { clamp, useForceUpdate } from "@mantine/hooks";
import { cls, formatNumber, getDOMRectCenter, mMapOf, rollDice } from "@project/shared/src/utils/Helper";
import { srand } from "@project/shared/src/utils/Random";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Addons } from "../game/definitions/Addons";
import { BaseWarmongerChangePerSec } from "../game/definitions/Constant";
import type { BattleResult } from "../game/definitions/Galaxy";
import { GameStateUpdated } from "../game/Events";
import { GameState } from "../game/GameState";
import { saveAfter } from "../game/LoadSave";
import { addAddon } from "../game/logic/AddonLogic";
import type { BattleInfo } from "../game/logic/BattleInfo";
import { getVictoryType } from "../game/logic/BattleLogic";
import { BattleType, BattleVictoryTypeLabel } from "../game/logic/BattleType";
import { findPlanet, getAddonReward } from "../game/logic/GalaxyLogic";
import { calculateRewardValue, getPeaceTreatyScore } from "../game/logic/PeaceTreatyLogic";
import { addResource, getStat } from "../game/logic/ResourceLogic";
import { Runtime } from "../game/logic/Runtime";
import { GalaxyScene } from "../scenes/GalaxyScene";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { AddonComp } from "./components/AddonComp";
import { DefeatedHeaderComp, VictoryHeaderComp } from "./components/BattleResultHeader";
import { FloatingTip } from "./components/FloatingTip";
import { hideLoading, showLoading } from "./components/LoadingComp";
import { NumberSelect } from "./components/NumberInput";
import { html } from "./components/RenderHTMLComp";
import { TextureComp } from "./components/TextureComp";
import { showReloadModal } from "./ReloadModal";
import { playSound } from "./Sound";

export function PeaceTreatyModal({
   battleScore,
   name,
   battleInfo,
}: {
   battleScore: number;
   name: string;
   battleInfo: BattleInfo;
}): React.ReactNode {
   const forceUpdate = useForceUpdate();
   const modal = useModal();
   const victoryType = getVictoryType(battleScore);
   const battleResult = useRef<BattleResult>({
      battleScore: battleScore,
      addons: new Map(),
      resources: new Map([
         ["VictoryPoint", victoryType === "Defeated" ? 0 : 1],
         ["XP", 0],
      ]),
   });
   const [peaceTreatyScore, peaceTreatyBreakdown] = useMemo(
      () => getPeaceTreatyScore(battleScore, G.save.state, G.runtime.random),
      [battleScore],
   );
   const [rewardValue, rewardBreakdown] = calculateRewardValue(battleResult.current, G.save.state);
   const leftOver = clamp(peaceTreatyScore - rewardValue, 0, Number.POSITIVE_INFINITY);
   const xpReward = getStat("XPPerSecond", G.save.state.stats) * (1 / BaseWarmongerChangePerSec) * (battleScore / 100);
   battleResult.current.resources.set("XP", (leftOver / 100) * xpReward);
   let texture = "Others/SpaceshipEnemy24";

   if (battleInfo.planetId) {
      const planet = findPlanet(battleInfo.planetId, G.save.data.galaxy);
      if (planet) {
         texture = `Galaxy/${planet.texture}`;
         const addons = getAddonReward(srand(planet.seed), G.save.state);
         addons.forEach((addon) => {
            if (!battleResult.current.addons.has(addon)) {
               battleResult.current.addons.set(addon, 0);
            }
         });
      }
   }

   if (battleResult.current.addons.size === 0) {
      const addons = getAddonReward(Math.random, G.save.state);
      addons.forEach((addon) => {
         if (!battleResult.current.addons.has(addon)) {
            battleResult.current.addons.set(addon, 0);
         }
      });
   }

   // The result and its rewards belong together, so this has to run inside `saveAfter`
   const signPeaceTreaty = async (from: DOMRect) => {
      showLoading();
      modal.close();

      G.speed = 1;
      G.runtime = new Runtime(G.save, new GameState());
      G.runtime.battleType = BattleType.Peace;
      G.runtime.createXPTarget();

      if (battleInfo.planetId) {
         const planet = findPlanet(battleInfo.planetId, G.save.data.galaxy);

         if (planet) {
            planet.battleResult = battleResult.current;
            planet.revealed = true;
         }

         G.scene.loadScene(GalaxyScene).select(battleInfo.planetId).lookAt(battleInfo.planetId);
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));

      hideLoading();
      GameStateUpdated.emit();

      if (victoryType !== "Defeated") {
         playSound("bling");
      }

      battleResult.current.resources.forEach((value, resource) => {
         if (value > 0) {
            addResource(resource, value, G.save.state.resources, getDOMRectCenter(from));
         }
      });

      battleResult.current.addons.forEach((count, addon) => {
         if (count > 0) {
            addAddon(addon, count, G.save.state, getDOMRectCenter(from));
         }
      });
   };

   return (
      <ModalComp size="xl">
         <div className="m10">
            {victoryType === "Defeated" ? (
               <DefeatedHeaderComp />
            ) : (
               <VictoryHeaderComp title={BattleVictoryTypeLabel[victoryType]()} />
            )}
            <div className="row text-lg">
               <TextureComp name="Others/Spaceship24" width={48} />
               <div>{$t(L.SpaceshipPrefix$1, G.save.state.name)}</div>
               <div className="f1" />
               <div>{$t(L.SpaceshipPrefix$1, name)}</div>
               <TextureComp name={texture} width={48} />
            </div>
            <div className="h10" />
            <div className="row">
               <div className="f1 panel stretch">
                  {peaceTreatyBreakdown.map((b) => (
                     <FloatingTip
                        disabled={!b.tooltip}
                        label={() => (b.tooltip ? html(b.tooltip) : null)}
                        key={b.label}
                     >
                        <div className={cls("row g5", b.className)}>
                           <div className="f1">{b.label}</div>
                           {typeof b.value === "number" ? (
                              <div>{b.value}</div>
                           ) : (
                              b.value.map((v, i) => <Dice key={i} value={v} />)
                           )}
                        </div>
                     </FloatingTip>
                  ))}
               </div>
               <div className="f1 panel stretch">
                  <div className="row">
                     <div className="f1">
                        <TextureComp name="Others/Trophy16" className="inline-middle" /> {$t(L.VictoryPoint)}
                     </div>
                     <NumberSelect
                        value={battleResult.current.resources.get("VictoryPoint") ?? 0}
                        canIncrease={(value) => victoryType !== "Defeated" && value < 9}
                        canDecrease={(value) => victoryType !== "Defeated" && value > 0}
                        onChange={(value) => {
                           battleResult.current.resources.set("VictoryPoint", value);
                           forceUpdate();
                        }}
                     />
                  </div>
                  {mMapOf(battleResult.current.addons, (addon, count) => {
                     return (
                        <div key={addon} className="row">
                           <FloatingTip label={() => <AddonComp addon={addon} showDetails showCraft={false} />}>
                              <div className="f1">
                                 <TextureComp name={`Addon/${addon}`} className="inline-middle" />{" "}
                                 {Addons[addon].name()}
                              </div>
                           </FloatingTip>
                           <NumberSelect
                              value={count}
                              canIncrease={(value) => victoryType !== "Defeated" && value < 9}
                              canDecrease={(value) => victoryType !== "Defeated" && value > 0}
                              onChange={(value) => {
                                 battleResult.current.addons.set(addon, value);
                                 forceUpdate();
                              }}
                           />
                        </div>
                     );
                  })}
                  <div className="row">
                     <div className="f1">
                        <TextureComp name="Others/XP" className="inline-middle" /> {$t(L.XP)}
                     </div>
                     <div>{formatNumber(battleResult.current.resources.get("XP") ?? 0)}</div>
                  </div>
               </div>
            </div>
            <div className="row my10" style={{ fontSize: "3rem" }}>
               <div className="f1 text-center">{peaceTreatyScore}</div>
               {peaceTreatyScore >= rewardValue ? (
                  <div className="mi text-green" style={{ fontSize: "3rem" }}>
                     sentiment_satisfied
                  </div>
               ) : (
                  <div className="mi text-red" style={{ fontSize: "3rem" }}>
                     sentiment_dissatisfied
                  </div>
               )}
               <div className="f1 text-center">{rewardValue}</div>
            </div>
            <button
               className="btn w100 filled p5"
               disabled={peaceTreatyScore < rewardValue}
               onClick={(e) => {
                  const from = (e.target as HTMLButtonElement).getBoundingClientRect();
                  saveAfter(() => signPeaceTreaty(from)).catch(showReloadModal);
               }}
            >
               <FloatingTip
                  disabled={victoryType === "Defeated"}
                  w={350}
                  label={() => (
                     <>
                        {html(
                           $t(
                              L.PeaceTreatyScoreDescHTML$1$2$3,
                              peaceTreatyScore,
                              leftOver,
                              formatNumber(battleResult.current.resources.get("XP") ?? 0),
                           ),
                        )}
                        <div className="h5" />
                        <div className="flex-table mx-10">
                           {rewardBreakdown.map((b) => (
                              <div className="row" key={b.label}>
                                 <div className="f1">{b.label}</div>
                                 <div>{b.value}</div>
                              </div>
                           ))}
                        </div>
                     </>
                  )}
               >
                  <div className="row g5">
                     <div className="mi">signature</div>
                     <div>{$t(L.SignPeaceTreaty)}</div>
                  </div>
               </FloatingTip>
            </button>
         </div>
      </ModalComp>
   );
}

function _Dice({ value }: { value: number }): React.ReactNode {
   const forceUpdate = useForceUpdate();
   const [dice, setDice] = useState(rollDice(6));
   useEffect(() => {
      for (let i = 0; i < 10; i++) {
         setTimeout(
            () => {
               if (i === 9) {
                  setDice(value);
               } else {
                  setDice(rollDice(6));
               }
               forceUpdate();
            },
            (i + 1) * 100,
         );
      }
   }, [forceUpdate, value]);
   return <TextureComp name={`Others/Dice${dice}`} />;
}

const Dice = memo(_Dice, (prev, next) => prev.value === next.value);
