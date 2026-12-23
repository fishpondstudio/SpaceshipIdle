import { Progress } from "@mantine/core";
import { cls, formatNumber } from "@project/shared/src/utils/Helper";
import { Config } from "../game/Config";
import { ElementPermanentColor } from "../game/definitions/Constant";
import { ElementImageComp } from "../game/ElementImage";
import { GameStateUpdated } from "../game/Events";
import { getBuildingName } from "../game/logic/BuildingLogic";
import {
   canUpgradeElement,
   getElementDesc,
   getElementUpgradeCost,
   revertElementUpgrade,
   tryUpgradeElement,
} from "../game/logic/QuantumElementLogic";
import { type ElementSymbol, GroupBlockLabel, PeriodicTable, StandardStateLabel } from "../game/PeriodicTable";
import { G } from "../utils/Global";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { ModalComp } from "../utils/ModalManager";
import { BuildingInfoComp } from "./components/BuildingInfoComp";
import { FloatingTip } from "./components/FloatingTip";
import { NumberSelect } from "./components/NumberInput";
import { html } from "./components/RenderHTMLComp";
import { TextureComp } from "./components/TextureComp";

export function ElementModal({ symbol }: { symbol: ElementSymbol }): React.ReactNode {
   refreshOnTypedEvent(GameStateUpdated);
   const element = PeriodicTable[symbol];
   const thisRun = G.save.state.elements.get(symbol);
   const permanent = G.save.state.permanentElements.get(symbol);
   const effect = Config.Elements.get(symbol);
   const b = typeof effect === "string" ? effect : undefined;
   if (!element) {
      return null;
   }
   return (
      <ModalComp
         size="lg"
         title={
            <>
               {element.name()} ({element.symbol})
            </>
         }
      >
         <div className="m15">
            <div className="row">
               <ElementImageComp symbol={element.symbol} w="100" color={ElementPermanentColor} />
               {b ? <TextureComp name={`Building/${b}`} width={32 * 3} /> : <div />}
               <div className="f1">
                  <div className="row">
                     <div className="f1">{$t(L.AtomicNumber)}</div>
                     <div>{element.atomicNumber}</div>
                  </div>
                  <div className="row">
                     <div className="f1">{$t(L.AtomicMass)}</div>
                     <div>{element.atomicMass}</div>
                  </div>
                  <div className="row">
                     <div className="f1">{$t(L.StandardState)}</div>
                     <div>{StandardStateLabel[element.standardState]()}</div>
                  </div>
                  <div className="row">
                     <div className="f1">{$t(L.Category)}</div>
                     <div>{GroupBlockLabel[element.groupBlock]()}</div>
                  </div>
                  {b ? (
                     <FloatingTip w={350} label={() => <BuildingInfoComp building={b} />}>
                        <div className="row">
                           <div className="f1">{$t(L.BoostModule)}</div>

                           <div>{getBuildingName(b)}</div>
                        </div>
                     </FloatingTip>
                  ) : (
                     <div className="text-right">{getElementDesc(symbol, 1)}</div>
                  )}
               </div>
            </div>
            {thisRun ? (
               <>
                  <div className="divider my10 mx-15" />
                  <div className="title mx0">
                     <div>{$t(L.ElementThisRun)}</div>
                     <div className="f1" />
                     {b ? (
                        <div className={cls(thisRun.amount > 0 ? "text-red" : null)}>
                           {$t(L.$1Unassigned, formatNumber(thisRun.amount))}
                        </div>
                     ) : (
                        <div>{formatNumber(thisRun.amount)}</div>
                     )}
                  </div>
                  <div className="divider my10 mx-15" />
                  {b ? (
                     <>
                        <div className="row">
                           <div className="f1">{$t(L.HPMultiplier)}</div>
                           <NumberSelect
                              value={thisRun.hp}
                              canIncrease={(value) => thisRun.amount > 0}
                              canDecrease={(value) => value > 0}
                              onChange={(value) => {
                                 const delta = value - thisRun.hp;
                                 thisRun.hp = value;
                                 thisRun.amount -= delta;
                                 GameStateUpdated.emit();
                              }}
                           />
                        </div>
                        <div className="row">
                           <div className="f1">{$t(L.DamageMultiplier)}</div>
                           <NumberSelect
                              value={thisRun.damage}
                              canIncrease={(value) => thisRun.amount > 0}
                              canDecrease={(value) => value > 0}
                              onChange={(value) => {
                                 const delta = value - thisRun.damage;
                                 thisRun.damage = value;
                                 thisRun.amount -= delta;
                                 GameStateUpdated.emit();
                              }}
                           />
                        </div>
                     </>
                  ) : (
                     <div className="row">
                        <div className="f1">{getElementDesc(symbol, thisRun.amount)}</div>
                     </div>
                  )}
               </>
            ) : null}
            {permanent ? (
               <>
                  <div className="divider my10 mx-15" />
                  <div className="title mx0">
                     <div className="f1">{$t(L.PermanentElement)}</div>
                     <div>{$t(L.$1Shards, formatNumber(permanent.amount))}</div>
                  </div>
                  <div className="divider my10 mx-15" />
                  {b ? (
                     <>
                        <div className="row g5">
                           <div className="f1">{$t(L.HPMultiplier)}</div>
                           <div>{$t(L.Level$1, permanent.hp)}</div>
                        </div>
                        <div className="h5" />
                        <div className="row">
                           <div className="f1">
                              <div className="row">
                                 <div className="f1 text-dimmed">{$t(L.RequiredShards)}</div>
                                 <div>
                                    {permanent.amount}/{getElementUpgradeCost(permanent.hp + 1)}
                                 </div>
                              </div>
                              <Progress
                                 className="f1"
                                 value={(100 * permanent.amount) / getElementUpgradeCost(permanent.hp + 1)}
                              />
                           </div>
                           <button
                              className="btn py5 px10 filled"
                              onClick={() => {
                                 if (tryUpgradeElement(symbol, "hp", G.save.state)) {
                                    GameStateUpdated.emit();
                                 }
                              }}
                              disabled={!canUpgradeElement(symbol, "hp", G.save.state)}
                           >
                              {$t(L.Upgrade)}
                           </button>
                           <FloatingTip label={() => html($t(L.RevertTooltipHTML))}>
                              <button
                                 disabled={permanent.hp <= 0}
                                 className="btn py5 px10"
                                 onClick={() => {
                                    revertElementUpgrade(symbol, "hp", G.save.state);
                                    GameStateUpdated.emit();
                                 }}
                              >
                                 {$t(L.Revert)}
                              </button>
                           </FloatingTip>
                        </div>
                        <div className="divider dashed mx-15 my10"></div>
                        <div className="row g5">
                           <div className="f1">{$t(L.DamageMultiplier)}</div>
                           <div>{$t(L.Level$1, permanent.damage)}</div>
                        </div>
                        <div className="h5" />
                        <div className="row">
                           <div className="f1">
                              <div className="row">
                                 <div className="f1 text-dimmed">{$t(L.RequiredShards)}</div>
                                 <div>
                                    {permanent.amount}/{getElementUpgradeCost(permanent.damage + 1)}
                                 </div>
                              </div>
                              <Progress
                                 className="f1"
                                 value={(100 * permanent.amount) / getElementUpgradeCost(permanent.damage + 1)}
                              />
                           </div>
                           <button
                              className="btn py5 px10 filled"
                              onClick={() => {
                                 if (tryUpgradeElement(symbol, "damage", G.save.state)) {
                                    GameStateUpdated.emit();
                                 }
                              }}
                              disabled={!canUpgradeElement(symbol, "damage", G.save.state)}
                           >
                              {$t(L.Upgrade)}
                           </button>
                           <FloatingTip label={() => html($t(L.RevertTooltipHTML))}>
                              <button
                                 disabled={permanent.damage <= 0}
                                 className="btn py5 px10"
                                 onClick={() => {
                                    revertElementUpgrade(symbol, "damage", G.save.state);
                                    GameStateUpdated.emit();
                                 }}
                              >
                                 {$t(L.Revert)}
                              </button>
                           </FloatingTip>
                        </div>
                     </>
                  ) : (
                     <>
                        <div className="row g5">
                           <div>{getElementDesc(symbol, permanent.hp)}</div>
                           <div className="f1" />
                           <div>{$t(L.Level$1, permanent.hp)}</div>
                        </div>
                        <div className="h5" />
                        <div className="row">
                           <div className="f1">
                              <div className="row">
                                 <div className="f1 text-dimmed">{$t(L.RequiredShards)}</div>
                                 <div>
                                    {permanent.amount}/{getElementUpgradeCost(permanent.hp + 1)}
                                 </div>
                              </div>
                              <Progress
                                 className="f1"
                                 value={(100 * permanent.amount) / getElementUpgradeCost(permanent.hp + 1)}
                              />
                           </div>
                           <button
                              className="btn py5 px10 filled"
                              onClick={() => {
                                 if (tryUpgradeElement(symbol, "hp", G.save.state)) {
                                    GameStateUpdated.emit();
                                 }
                              }}
                              disabled={!canUpgradeElement(symbol, "hp", G.save.state)}
                           >
                              {$t(L.Upgrade)}
                           </button>
                           <FloatingTip label={() => html($t(L.RevertTooltipHTML))}>
                              <button
                                 disabled={permanent.hp <= 0}
                                 className="btn py5 px10"
                                 onClick={() => {
                                    revertElementUpgrade(symbol, "hp", G.save.state);
                                    GameStateUpdated.emit();
                                 }}
                              >
                                 {$t(L.Revert)}
                              </button>
                           </FloatingTip>
                        </div>
                     </>
                  )}
               </>
            ) : null}
         </div>
      </ModalComp>
   );
}
