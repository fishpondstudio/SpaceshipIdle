import { formatHMS, formatNumber, HOUR, SECOND } from "@project/shared/src/utils/Helper";
import { getStat } from "../game/logic/ResourceLogic";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";

export function VictoryPointPerHourRowComp(): React.ReactNode {
   const vpPerHour = G.runtime.leftStat.victoryPointPerHour.value;
   if (vpPerHour === 0) return null;
   return (
      <div className="row fstart">
         <div className="f1">
            <div>{$t(L.VictoryPointPerHour)}</div>
            <div className="text-xs text-space">
               -{" "}
               {$t(
                  L.TimeUntilNextReward$1,
                  formatHMS(HOUR - getStat("VictoryPointTimer", G.save.state.stats) * SECOND),
               )}
            </div>
         </div>
         <div>{formatNumber(vpPerHour)}</div>
      </div>
   );
}
