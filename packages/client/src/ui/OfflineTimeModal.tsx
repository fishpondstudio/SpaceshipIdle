import { clamp, formatHMS, formatNumber, getElementCenter, SECOND } from "@project/shared/src/utils/Helper";
import { GameStateUpdated } from "../game/Events";
import { addResource, getMaxTimeWarp, resourceOf } from "../game/logic/ResourceLogic";
import { G } from "../utils/Global";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { FloatingTip } from "./components/FloatingTip";
import { playSound } from "./Sound";
import { MaxTimeWarpComp } from "./WarpSpeedMenuComp";

function getWarpToAdd(warp: number): number {
   const [max] = getMaxTimeWarp(G.save.state);
   const currentWarp = resourceOf("Warp", G.save.state.resources).current;
   return clamp(max * 3600 - currentWarp, 0, warp);
}

export function OfflineTimeModal({ offlineTime }: { offlineTime: number }): React.ReactNode {
   refreshOnTypedEvent(GameStateUpdated);
   const modal = useModal();
   const warp = Math.floor(offlineTime / SECOND);
   const [max] = getMaxTimeWarp(G.save.state);
   const currentWarp = resourceOf("Warp", G.save.state.resources).current;
   const warpToAdd = getWarpToAdd(warp);
   return (
      <ModalComp size="sm" title={$t(L.OfflineTime)}>
         <div className="m10">
            <div className="text-center text-sm text-dimmed">{$t(L.OfflineTime)}</div>
            <div className="text-center" style={{ fontSize: "4.8rem" }}>
               {formatHMS(offlineTime)}
            </div>
            <div className="text-sm">{$t(L.OfflineTimeDescV2$1, formatNumber(warpToAdd))}</div>
            <div className="divider dashed mx-10 my5" />
            <div className="row g5">
               <div className="f1">{$t(L.TimeWarp)}</div>
               <div className="text-right">
                  <span className="text-dimmed text-sm">({formatNumber(currentWarp)})</span>{" "}
                  {$t(L.$1HourShort, formatNumber(currentWarp / 3600))}
               </div>
            </div>
            <FloatingTip w={300} label={() => <MaxTimeWarpComp gs={G.save.state} />}>
               <div className="row g5">
                  <div className="f1">{$t(L.MaxTimeWarp)}</div>
                  <div className="text-right">{$t(L.$1HourShort, formatNumber(max))}</div>
               </div>
            </FloatingTip>
            {warp + currentWarp > max * 3600 ? (
               <div className="text-yellow text-sm">
                  <div className="mi sm inline">error</div> {$t(L.MaxTimeWarpReachedDesc)}
               </div>
            ) : null}
            <div className="divider dashed mx-10 my5" />
            <div className="h5" />
            <div className="row">
               <button
                  className="btn w100 p5 filled"
                  data-skip-sound
                  onClick={(e) => {
                     // The button can still be clicked while the modal fades out
                     if (G.save.state.offlineTime < offlineTime) {
                        return;
                     }
                     G.save.state.offlineTime -= offlineTime;
                     const amount = getWarpToAdd(warp);
                     if (amount > 0) {
                        playSound("bling");
                        addResource(
                           "Warp",
                           amount,
                           G.save.state.resources,
                           getElementCenter(e.target as HTMLButtonElement),
                        );
                     } else {
                        playSound("click");
                     }
                     modal.close();
                  }}
               >
                  {$t(L.TimeWarp)} +{formatNumber(warpToAdd)}
               </button>
            </div>
         </div>
      </ModalComp>
   );
}
