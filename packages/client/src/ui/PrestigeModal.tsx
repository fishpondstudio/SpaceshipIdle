import { Select } from "@mantine/core";
import { cls, mReduceOf } from "@project/shared/src/utils/Helper";
import { useState } from "react";
import { type Blueprint, Blueprints } from "../game/definitions/Blueprints";
import { ShipClass, ShipClassList } from "../game/definitions/ShipClass";
import { saveGame, stopSaving } from "../game/LoadSave";
import { prestige } from "../game/logic/PrestigeLogic";
import { getTotalElementLevels } from "../game/logic/QuantumElementLogic";
import { getFullShipBlueprint } from "../game/logic/ShipLogic";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { FloatingTip } from "./components/FloatingTip";
import { showLoading } from "./components/LoadingComp";
import { html } from "./components/RenderHTMLComp";
import { TextureComp } from "./components/TextureComp";
import { PrestigeReason } from "./PrestigeReason";
import { showReloadModal } from "./ReloadModal";
import { ShipBlueprintComp } from "./ShipBlueprintModal";

export function PrestigeModal({ reason }: { reason: PrestigeReason }): React.ReactNode {
   const modal = useModal();
   const fromThisRun = mReduceOf(G.save.state.elements, (prev, k, v) => prev + v.hp + v.damage + v.amount, 0);
   const [blueprint, setBlueprint] = useState<Blueprint>(G.save.state.blueprint);
   const shipLayout = getFullShipBlueprint(Blueprints[blueprint].blueprint);
   const [shipClass, setShipClass] = useState<ShipClass>(ShipClassList[0]);
   const requiredElementLevel = Blueprints[blueprint].elementLevel;
   const currentElementLevel = getTotalElementLevels(G.save.state);
   const desc = Blueprints[blueprint].desc;
   return (
      <ModalComp size="sm" title={reason === PrestigeReason.None ? $t(L.Prestige) : null}>
         <>
            {reason === PrestigeReason.Incompatible ? (
               <>
                  <div className="row panel red m10 text-sm">
                     <div className="mi lg fstart">sync_problem</div>
                     <div>{$t(L.PrestigeReasonInvalidShip)}</div>
                  </div>
                  <div className="divider my10" />
               </>
            ) : (
               <div className="h10" />
            )}
            <div className="title">{$t(L.PrestigeRewards)}</div>
            <div className="divider my10" />
            <div className="row m10">
               <div>{$t(L.ElementThisRun)}</div>
               <FloatingTip label={() => html($t(L.ElementThisRunTooltipHTML))}>
                  <div className="mi sm">info</div>
               </FloatingTip>
               <div className="f1" />
               <div className="text-green">+{fromThisRun}</div>
            </div>
            <div className="divider my10" />
            <FloatingTip
               label={() =>
                  html(
                     $t(
                        L.ThisShipBlueprintRequiresPermanentElementLevelYouCurrentlyHave$1$2,
                        requiredElementLevel,
                        currentElementLevel,
                     ),
                  )
               }
            >
               <div className="title g5">
                  <div className="f1">{$t(L.NewShipBlueprint)}</div>
                  <TextureComp name="Others/Element16" />
                  <div>{requiredElementLevel}</div>
                  {currentElementLevel >= requiredElementLevel ? (
                     <div className="mi xs text-green">check_circle</div>
                  ) : (
                     <div className="mi xs text-red">cancel</div>
                  )}
               </div>
            </FloatingTip>
            <div className="divider my10" />
            <Select
               className="m10"
               checkIconPosition="right"
               allowDeselect={false}
               data={Object.entries(Blueprints).map(([key, def]) => ({
                  label: $t(L.SpaceshipPrefix$1, def.name()),
                  value: key,
               }))}
               value={blueprint}
               onChange={(value) => setBlueprint(value as Blueprint)}
            />
            {desc ? (
               <div className="panel m10 py5">
                  <div className="h5" />
                  <div className="title my5">{$t(L.UniqueBonus)}</div>
                  <div className="h5" />
                  {html(desc(), { className: "render-html" })}
               </div>
            ) : null}
            <div className="panel p0 m10">
               <div className="row g0">
                  <div className="f1 stretch ship-blueprint-tabs sm">
                     {ShipClassList.map((shipClass_) => (
                        <div
                           className={cls(shipClass_ === shipClass ? "active" : null)}
                           key={shipClass_}
                           onClick={() => {
                              setShipClass(shipClass_);
                           }}
                        >
                           {ShipClass[shipClass_].name()}
                        </div>
                     ))}
                  </div>
                  <div className="divider vertical"></div>
                  <div className="m20">
                     <ShipBlueprintComp
                        layout={shipLayout}
                        highlight={new Set(Blueprints[blueprint].blueprint[shipClass])}
                        width={200}
                     />
                  </div>
               </div>
            </div>
            <div className="m10">
               <button
                  className="btn w100 filled p5 g5 row text-lg"
                  onClick={async () => {
                     modal.close();
                     showLoading();
                     prestige(G.save, blueprint);
                     try {
                        await saveGame();
                     } catch (error) {
                        stopSaving();
                        showReloadModal(error);
                        return;
                     }
                     window.location.reload();
                  }}
               >
                  <div>{$t(L.Prestige)}</div>
                  <div>
                     +{fromThisRun} <TextureComp name="Others/Element16" className="inline-middle" /> {$t(L.Shards)}
                  </div>
               </button>
            </div>
         </>
      </ModalComp>
   );
}
