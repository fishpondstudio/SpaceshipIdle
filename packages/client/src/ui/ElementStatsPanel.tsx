import { getTotalElementLevels, getTotalElementShards } from "../game/logic/QuantumElementLogic";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";

export function ElementStatsPanel(): React.ReactNode {
   return (
      <div className="top-left-panel flex-table g50">
         <div className="row">
            <div className="f1">{$t(L.PermanentElementLevels)}</div>
            <div>{getTotalElementLevels(G.save.state)}</div>
         </div>
         <div className="row">
            <div className="f1">{$t(L.PermanentElementShards)}</div>
            <div>{getTotalElementShards(G.save.state)}</div>
         </div>
      </div>
   );
}
