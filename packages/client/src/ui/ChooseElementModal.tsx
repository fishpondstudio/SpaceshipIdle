import { getDefaultZIndex, type PaperProps, Progress, Transition } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { removeFrom } from "@project/shared/src/utils/Helper";
import { useEffect } from "react";
import { ElementPermanentColor, ElementThisRunColor } from "../game/definitions/Constant";
import { ElementImageComp } from "../game/ElementImage";
import { GameOptionUpdated, GameStateUpdated } from "../game/Events";
import type { ElementChoice } from "../game/GameState";
import { addElementShard, addElementThisRun } from "../game/logic/PrestigeLogic";
import { getElementDesc, getElementUpgradeCost } from "../game/logic/QuantumElementLogic";
import { type ElementSymbol, PeriodicTable } from "../game/PeriodicTable";
import { runFunc, sequence } from "../utils/actions/ActionHelper";
import { CustomAction } from "../utils/actions/CustomAction";
import { Easing } from "../utils/actions/Easing";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { showPanel } from "./common/ShowPanel";
import "./ChooseElementModal.css";
import { Config } from "../game/Config";
import { getBuildingName } from "../game/logic/BuildingLogic";
import { BuildingInfoComp } from "./components/BuildingInfoComp";
import { FloatingTip } from "./components/FloatingTip";
import { TextureComp } from "./components/TextureComp";
import { playSound } from "./Sound";

export function ChooseElementModal({
   choice,
   sound = true,
   permanent = false,
}: {
   choice: ElementChoice;
   sound?: boolean;
   permanent: boolean;
}): React.ReactNode {
   const modal = useModal();
   useEffect(() => {
      if (sound) {
         playSound("upgrade");
      }
   }, [sound]);
   return (
      <ModalComp size="xl">
         <div className="m10">
            <div className="text-center text-xl">
               {permanent ? $t(L.ChoosePermanentElementShards) : $t(L.AnElementHasBeenDiscovered)}
            </div>
            <div className="h10" />
            <div className="row">
               {choice.choices.map((symbol, idx) => (
                  <ElementOption
                     key={idx}
                     symbol={symbol}
                     permanent={permanent}
                     onClick={() => {
                        const choices = permanent ? G.save.data.permanentElementChoices : G.save.data.elementChoices;
                        const success = removeFrom(choices, choice);
                        if (success) {
                           if (permanent) {
                              addElementShard(G.save.state, symbol, 1);
                              GameOptionUpdated.emit();
                           } else {
                              addElementThisRun(G.save.state, symbol, 1);
                              GameStateUpdated.emit();
                           }
                        }
                        if (choices.length > 0) {
                           showPanel(
                              ChooseElementModal,
                              { sound: false, choice: choices[0], permanent },
                              { replace: modal.id },
                           );
                        } else {
                           modal.close();
                        }
                     }}
                  />
               ))}
            </div>
         </div>
      </ModalComp>
   );
}

function ElementOption({
   symbol,
   permanent,
   onClick,
   ...props
}: { symbol: ElementSymbol; permanent: boolean; onClick: () => void } & PaperProps): React.ReactNode {
   const data = PeriodicTable[symbol];
   const [opened, { open }] = useDisclosure(false);
   useEffect(() => open(), [open]);
   if (!data) {
      return null;
   }
   const currentHPMultiplier = G.save.state.permanentElements.get(symbol)?.hp ?? 0;
   const currentDamageMultiplier = G.save.state.permanentElements.get(symbol)?.damage ?? 0;
   const currentAmount = G.save.state.permanentElements.get(symbol)?.amount ?? 0;
   const thisRun = G.save.state.elements.get(symbol);
   const effect = Config.Elements.get(symbol);
   return (
      <Transition mounted={opened} transition="pop" duration={1000} timingFunction="ease" keepMounted>
         {(transitionStyle) => (
            <div
               className="element-card sf-frame"
               {...props}
               style={transitionStyle}
               onClick={(e) => {
                  const img = (e.currentTarget as HTMLElement).querySelector("img");
                  if (img) {
                     const rect = img.getBoundingClientRect();
                     const clone = img.cloneNode(true) as HTMLImageElement;
                     clone.style.zIndex = String(getDefaultZIndex("modal") + 2);
                     clone.style.position = "fixed";
                     clone.style.left = `${rect.left}px`;
                     clone.style.top = `${rect.top}px`;
                     clone.style.width = `${rect.width}px`;
                     clone.style.height = `${rect.height}px`;
                     clone.style.backgroundColor = "var(--mantine-color-body)";
                     clone.style.pointerEvents = "none";
                     document.body.appendChild(clone);
                     sequence(
                        new CustomAction(
                           () => {
                              const rect = clone.getBoundingClientRect();
                              return { x: rect.x, y: rect.y, scale: 1 };
                           },
                           ({ x, y, scale }) => {
                              clone.style.left = `${x}px`;
                              clone.style.top = `${y}px`;
                              clone.style.transform = `scale(${scale})`;
                              clone.style.opacity = `${scale}`;
                           },
                           (initial, target, factor) => {
                              return {
                                 x: initial.x + (target.x - initial.x) * factor,
                                 y: initial.y + (target.y - initial.y) * factor,
                                 scale: initial.scale + (target.scale - initial.scale) * factor,
                              };
                           },
                           { x: window.innerWidth / 2 - rect.width / 2, y: window.innerHeight, scale: 0 },
                           0.5,
                           Easing.InCubic,
                        ),
                        runFunc(() => {
                           clone.remove();
                        }),
                     ).start();
                  }
                  onClick();
               }}
            >
               <ElementImageComp symbol={symbol} color={permanent ? ElementPermanentColor : ElementThisRunColor} />
               <div className="h10" />
               {typeof effect === "string" ? (
                  <FloatingTip
                     w={350}
                     label={() => (
                        <>
                           <div className="row g5">
                              <TextureComp name={`Building/${effect}`} />
                              <div className="text-lg">{getBuildingName(effect)}</div>
                           </div>
                           <BuildingInfoComp building={effect} />
                        </>
                     )}
                  >
                     <div className="f1 text-center">{getElementDesc(symbol, 1)}</div>
                  </FloatingTip>
               ) : (
                  <div className="f1 text-center">{getElementDesc(symbol, 1)}</div>
               )}
               <div className="h10" />
               <div className="divider mx-15 mb5" />
               {permanent ? null : (
                  <>
                     {typeof effect === "string" ? (
                        <FloatingTip
                           w={300}
                           label={() => (
                              <>
                                 <div className="text-space">{$t(L.ElementThisRun)}</div>
                                 <div className="row">
                                    <div className="f1">{$t(L.HPMultiplier)}</div>
                                    <div>{thisRun?.hp ?? 0}</div>
                                 </div>
                                 <div className="row">
                                    <div className="f1">{$t(L.DamageMultiplier)}</div>
                                    <div>{thisRun?.damage ?? 0}</div>
                                 </div>
                                 <div className="row">
                                    <div className="f1">{$t(L.Unassigned)}</div>
                                    <div>{thisRun?.amount ?? 0}</div>
                                 </div>
                              </>
                           )}
                        >
                           <div className="row">
                              <div className="f1">{$t(L.ThisRun)}</div>
                              <div>
                                 {thisRun?.hp ?? 0} + {thisRun?.damage ?? 0} ({thisRun?.amount ?? 0})
                              </div>
                           </div>
                        </FloatingTip>
                     ) : (
                        <div className="row">
                           <div className="f1">{$t(L.ThisRun)}</div>
                           <div>{thisRun?.amount ?? 0}</div>
                        </div>
                     )}
                     <div className="divider mx-15 my5" />
                  </>
               )}
               {typeof effect === "string" ? (
                  <FloatingTip
                     w={300}
                     label={() => (
                        <>
                           <div className="text-space">{$t(L.PermanentElement)}</div>
                           <div className="row">
                              <div className="f1">{$t(L.HPMultiplier)}</div>
                              <div>{currentHPMultiplier}</div>
                           </div>
                           <div className="row">
                              <div className="f1">{$t(L.DamageMultiplier)}</div>
                              <div>{currentHPMultiplier}</div>
                           </div>
                        </>
                     )}
                  >
                     <div className="row">
                        <div className="f1">{$t(L.Permanent)}</div>
                        <div>
                           {currentHPMultiplier} + {currentDamageMultiplier}
                        </div>
                     </div>
                  </FloatingTip>
               ) : (
                  <div className="row">
                     <div className="f1">{$t(L.Permanent)}</div>
                     <div>{currentHPMultiplier}</div>
                  </div>
               )}
               <div className="row">
                  <div className="f1">{$t(L.Shards)}</div>
                  <div>
                     {currentAmount} / {getElementUpgradeCost(currentHPMultiplier + 1)}
                  </div>
               </div>
               <div className="h5" />
               <Progress value={(100 * currentAmount) / getElementUpgradeCost(currentHPMultiplier + 1)} />
            </div>
         )}
      </Transition>
   );
}
