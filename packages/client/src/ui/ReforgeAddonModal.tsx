import { SegmentedControl } from "@mantine/core";
import { getElementCenter } from "@project/shared/src/utils/Helper";
import type React from "react";
import { useState } from "react";
import { type Addon, Addons } from "../game/definitions/Addons";
import { GameStateUpdated } from "../game/Events";
import { addAddon, deductAddon, getReforgeCost, getReforgeVictoryPoint } from "../game/logic/AddonLogic";
import { showSuccess } from "../game/logic/AlertLogic";
import { addResource, canSpendResource, resourceOf, trySpendResource } from "../game/logic/ResourceLogic";
import { G } from "../utils/Global";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { ModalComp } from "../utils/ModalManager";
import { FloatingTip } from "./components/FloatingTip";
import { ResourceListComp, ResourceRequirementComp } from "./components/ResourceListComp";
import { TextureComp } from "./components/TextureComp";
import { SelectAddonComp } from "./SelectAddonComp";
import { playSound } from "./Sound";

export function ReforgeAddonModal(): React.ReactNode {
   const [tab, setTab] = useState<"addon" | "victorypoint">("addon");
   return (
      <ModalComp>
         <>
            <SegmentedControl
               style={{ background: "transparent" }}
               data={[
                  {
                     value: "addon",
                     label: $t(L.Addon),
                  },
                  {
                     value: "victorypoint",
                     label: $t(L.VictoryPoint),
                  },
               ]}
               className="p5 w100"
               onChange={(value) => setTab(value as "addon" | "victorypoint")}
               value={tab}
            />
            <div className="divider" />
            {tab === "addon" ? <AddonToAddonTab /> : <AddonToVictoryPointTab />}
         </>
      </ModalComp>
   );
}

function AddonToVictoryPointTab(): React.ReactNode {
   refreshOnTypedEvent(GameStateUpdated);
   const [fromAddon, setFromAddon] = useState<Addon | null>(null);
   const reforgeCost = fromAddon ? getReforgeVictoryPoint(fromAddon, G.save.state) : 0;
   return (
      <div className="m10">
         <SelectAddonComp value={fromAddon} onChange={setFromAddon} />
         {reforgeCost === 0 ? <div className="panel yellow mt10">{$t(L.ReforgeAddonVictoryPointDesc)}</div> : null}
         {fromAddon && reforgeCost > 0 ? (
            <div className="panel mt10">
               <div className="title">{$t(L.Consume)}</div>
               <div className="h5" />
               <div className="row g5">
                  <TextureComp name={`Addon/${fromAddon}`} />
                  <div>{Addons[fromAddon].name()}</div>
                  <div className="text-space">x{reforgeCost}</div>
                  <div className="f1" />
                  <div className="text-dimmed text-sm">
                     {$t(L.YouHave$1, G.save.state.addons.get(fromAddon)?.amount ?? 0)}
                  </div>
                  {reforgeCost > 0 && (G.save.state.addons.get(fromAddon)?.amount ?? 0) >= reforgeCost ? (
                     <div className="mi text-green sm">check_circle</div>
                  ) : (
                     <div className="mi text-red sm">cancel</div>
                  )}
               </div>
               <div className="divider my10 mx-10" />
               <div className="title">{$t(L.Produce)}</div>
               <div className="h5" />
               <div className="row g5">
                  <TextureComp name={"Others/Trophy16"} />
                  <div>{$t(L.VictoryPoint)}</div>
                  <div className="text-space">x1</div>
                  <div className="f1" />
               </div>
            </div>
         ) : null}
         <div className="h10" />
         <FloatingTip
            w={300}
            label={() => (
               <>
                  <div>{$t(L.TheFollowingResourcesWillBeConsumed)}</div>
                  <div className="h5" />
                  <div className="flex-table mx-10">
                     {fromAddon && reforgeCost > 0 ? (
                        <ResourceRequirementComp
                           name={Addons[fromAddon].name()}
                           required={-reforgeCost}
                           current={G.save.state.addons.get(fromAddon)?.amount ?? 0}
                           texture={`Addon/${fromAddon}`}
                        />
                     ) : null}
                  </div>
               </>
            )}
         >
            <button
               className="btn w100 filled row py5"
               data-skip-sound
               disabled={
                  reforgeCost === 0 || !fromAddon || (G.save.state.addons.get(fromAddon)?.amount ?? 0) < reforgeCost
               }
               onClick={(e) => {
                  if (
                     reforgeCost === 0 ||
                     !fromAddon ||
                     (G.save.state.addons.get(fromAddon)?.amount ?? 0) < reforgeCost
                  ) {
                     playSound("error");
                     return;
                  }
                  deductAddon(fromAddon, reforgeCost, G.save.state);
                  addResource("VictoryPoint", 1, G.save.state.resources, getElementCenter(e.target as HTMLElement));
                  GameStateUpdated.emit();
                  playSound("bling");
                  showSuccess($t(L.AddOnReforgedSuccessfully$1, $t(L.VictoryPoint)));
               }}
            >
               <div className="mi">chart_data</div>
               <div>{$t(L.Reforge)}</div>
            </button>
         </FloatingTip>
      </div>
   );
}

function AddonToAddonTab(): React.ReactNode {
   refreshOnTypedEvent(GameStateUpdated);
   const [fromAddon, setFromAddon] = useState<Addon | null>(null);
   const [toAddon, setToAddon] = useState<Addon | null>(null);
   const reforgeCost = fromAddon && toAddon ? getReforgeCost(fromAddon, toAddon) : 0;
   return (
      <div className="m10">
         <SelectAddonComp value={fromAddon} onChange={setFromAddon} />
         <div className="cc my5">
            <div className="mi">south</div>
         </div>
         <SelectAddonComp value={toAddon} onChange={setToAddon} />
         {reforgeCost === 0 ? <div className="panel yellow mt10">{$t(L.ReforgeAddonDesc)}</div> : null}
         {fromAddon && toAddon && reforgeCost > 0 ? (
            <div className="panel mt10">
               <div className="title">{$t(L.Consume)}</div>
               <div className="h5" />
               <div className="row g5">
                  <TextureComp name={`Addon/${fromAddon}`} />
                  <div>{Addons[fromAddon].name()}</div>
                  <div className="text-space">x{reforgeCost}</div>
                  <div className="f1" />
                  <div className="text-dimmed text-sm">
                     {$t(L.YouHave$1, G.save.state.addons.get(fromAddon)?.amount ?? 0)}
                  </div>
                  {reforgeCost > 0 && (G.save.state.addons.get(fromAddon)?.amount ?? 0) >= reforgeCost ? (
                     <div className="mi text-green sm">check_circle</div>
                  ) : (
                     <div className="mi text-red sm">cancel</div>
                  )}
               </div>
               <div className="divider my10 mx-10" />
               <div className="title">{$t(L.Produce)}</div>
               <div className="h5" />
               <div className="row g5">
                  <TextureComp name={`Addon/${toAddon}`} />
                  <div>{Addons[toAddon].name()}</div>
                  <div className="text-space">x1</div>
                  <div className="f1" />
               </div>
               <div className="divider my10 mx-10" />
               <div className="title">{$t(L.ReforgeCost)}</div>
               <div className="h5" />
               <div className="row g5">
                  <TextureComp name={"Others/Trophy16"} />
                  <div>{$t(L.VictoryPoint)}</div>
                  <div className="text-space">x1</div>
                  <div className="f1" />
                  <div className="text-dimmed text-sm">
                     {$t(L.YouHave$1, resourceOf("VictoryPoint", G.save.state.resources).current)}
                  </div>
                  {canSpendResource("VictoryPoint", 1, G.save.state.resources) ? (
                     <div className="mi text-green sm">check_circle</div>
                  ) : (
                     <div className="mi text-red sm">cancel</div>
                  )}
               </div>
            </div>
         ) : null}
         <div className="h10" />
         <FloatingTip
            w={300}
            label={() => (
               <>
                  <div>{$t(L.TheFollowingResourcesWillBeConsumed)}</div>
                  <div className="h5" />
                  <div className="flex-table mx-10">
                     {fromAddon && reforgeCost > 0 ? (
                        <ResourceRequirementComp
                           name={Addons[fromAddon].name()}
                           required={-reforgeCost}
                           current={G.save.state.addons.get(fromAddon)?.amount ?? 0}
                           texture={`Addon/${fromAddon}`}
                        />
                     ) : null}
                     <ResourceListComp res={{ VictoryPoint: -1 }} />
                  </div>
               </>
            )}
         >
            <button
               className="btn w100 filled row py5"
               data-skip-sound
               disabled={
                  reforgeCost === 0 ||
                  !fromAddon ||
                  !toAddon ||
                  (G.save.state.addons.get(fromAddon)?.amount ?? 0) < reforgeCost ||
                  !canSpendResource("VictoryPoint", 1, G.save.state.resources)
               }
               onClick={(e) => {
                  if (reforgeCost === 0 || !fromAddon || !toAddon) {
                     playSound("error");
                     return;
                  }
                  const currentAmount = G.save.state.addons.get(fromAddon)?.amount ?? 0;
                  if (currentAmount < reforgeCost) {
                     playSound("error");
                     return;
                  }
                  if (!canSpendResource("VictoryPoint", 1, G.save.state.resources)) {
                     playSound("error");
                     return;
                  }
                  trySpendResource("VictoryPoint", 1, G.save.state.resources);
                  deductAddon(fromAddon, reforgeCost, G.save.state);
                  addAddon(toAddon, 1, G.save.state, getElementCenter(e.target as HTMLElement));
                  GameStateUpdated.emit();
                  playSound("bling");
                  showSuccess($t(L.AddOnReforgedSuccessfully$1, Addons[toAddon].name()));
               }}
            >
               <div className="mi">chart_data</div>
               <div>{$t(L.Reforge)}</div>
            </button>
         </FloatingTip>
      </div>
   );
}
