import { cls } from "@project/shared/src/utils/Helper";
import type { Planet } from "../../game/definitions/Galaxy";
import { getWarConsequences } from "../../game/logic/GalaxyLogic";
import { getWarmongerPenalty } from "../../game/logic/PeaceTreatyLogic";
import { resourceOf } from "../../game/logic/ResourceLogic";
import { G } from "../../utils/Global";
import { $t, L } from "../../utils/i18n";
import { ResourceRequirementComp } from "./ResourceListComp";

export function DeclareWarCostComp({ planet }: { planet?: Planet }): React.ReactNode {
   const penalties = getWarConsequences(G.save.state, planet);
   const warmonger = getWarmongerPenalty(G.save.state);
   return (
      <>
         <div>{$t(L.TheCostOfDeclaringWarIsAsFollows)}</div>
         <div className="h5" />
         <div className="flex-table mx-10">
            <ResourceRequirementComp
               name={$t(L.VictoryPoint)}
               desc={`- ${$t(L.WarmongerPenalty)}: ${warmonger}`}
               required={-warmonger}
               current={resourceOf("VictoryPoint", G.save.state.resources).current}
               texture="Others/Trophy16"
            />
         </div>
         <div className="divider my10 mx-10 dashed"></div>
         <div>{$t(L.DeclaringWarWillResultInTheFollowingConsequences)}</div>
         <div className="h5" />
         <div className="flex-table mx-10">
            {penalties.map((penalty) => {
               return (
                  <div key={penalty.name} className="row">
                     <div className="f1">
                        <div>{penalty.name}</div>
                        {penalty.desc ? <div className="text-xs text-space">{penalty.desc}</div> : null}
                     </div>
                     <div className={cls(penalty.value > 0 ? "text-red" : "text-green")}>+{penalty.value}</div>
                  </div>
               );
            })}
         </div>
      </>
   );
}
