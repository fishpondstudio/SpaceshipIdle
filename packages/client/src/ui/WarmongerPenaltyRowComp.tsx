import { formatHMS, SECOND } from "@project/shared/src/utils/Helper";
import { getWarmongerPenalty } from "../game/logic/PeaceTreatyLogic";
import { getStat } from "../game/logic/ResourceLogic";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";

export function WarmongerPenaltyRowComp(): React.ReactNode {
   const warmongerPenalty = getWarmongerPenalty(G.save.state);
   const rawWarmongerPenalty = getStat("Warmonger", G.save.state.stats);
   return (
      <>
         <div className="f1">
            <div>{$t(L.WarmongerPenalty)}</div>
            {rawWarmongerPenalty > G.runtime.leftStat.warmongerMin.value ? (
               <div className="text-xs text-space">
                  <div>
                     - {$t(L.WarmongerPenaltyDecrease)}: {G.runtime.leftStat.warmongerDecrease.value}/s (
                     {formatHMS(SECOND / G.runtime.leftStat.warmongerDecrease.value)})
                  </div>
                  <div>
                     - {$t(L.TimeToZero)}{" "}
                     {formatHMS(((rawWarmongerPenalty - 0) * SECOND) / G.runtime.leftStat.warmongerDecrease.value)}
                  </div>
                  <div>
                     - {$t(L.TimeToMin)}{" "}
                     {formatHMS(
                        ((rawWarmongerPenalty - G.runtime.leftStat.warmongerMin.value) * SECOND) /
                           G.runtime.leftStat.warmongerDecrease.value,
                     )}
                  </div>
               </div>
            ) : null}
         </div>
         <div>{warmongerPenalty}</div>
      </>
   );
}
