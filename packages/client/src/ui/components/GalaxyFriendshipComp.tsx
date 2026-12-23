import { Progress, Switch } from "@mantine/core";
import {
   formatHM,
   formatHMS,
   formatPercent,
   getElementCenter,
   hasFlag,
   SECOND,
   setFlag,
   toggleFlag,
} from "@project/shared/src/utils/Helper";
import { Bonus } from "../../game/definitions/Bonus";
import { FriendshipBaseCost, FriendshipDurationSeconds } from "../../game/definitions/Constant";
import { type Planet, PlanetFlags } from "../../game/definitions/Galaxy";
import { GameStateUpdated } from "../../game/Events";
import { getAvailableFriendship } from "../../game/logic/GalaxyLogic";
import { getWarmongerPenalty } from "../../game/logic/PeaceTreatyLogic";
import { canSpendResource, getStat, resourceOf, trySpendResource } from "../../game/logic/ResourceLogic";
import { G } from "../../utils/Global";
import { refreshOnTypedEvent } from "../../utils/Hook";
import { $t, L } from "../../utils/i18n";
import { playSound } from "../Sound";
import { FloatingTip } from "./FloatingTip";
import { html } from "./RenderHTMLComp";
import { ResourceRequirementComp } from "./ResourceListComp";
import { TextureComp } from "./TextureComp";

export function GalaxyFriendshipComp({ planet }: { planet: Planet }): React.ReactNode {
   refreshOnTypedEvent(GameStateUpdated);
   if (planet.friendshipTimeLeft > 0) {
      const progress = 1 - planet.friendshipTimeLeft / FriendshipDurationSeconds;
      const timeLeft = planet.friendshipTimeLeft;
      if (timeLeft > 0) {
         return (
            <>
               <div className="panel">
                  <div className="title text-green">{$t(L.Rewards)}</div>
                  <div className="h5" />
                  {html(Bonus[planet.friendshipBonus].desc(G.runtime), { className: "render-html" })}
               </div>
               <div className="h10" />
               <Progress size="lg" value={progress * 100} />
               <div className="h5" />
               <div className="row">
                  <div className="f1">{$t(L.TimeLeft)}</div>
                  <div>
                     <span className="text-dimmed text-sm">({formatPercent(progress)})</span>{" "}
                     {formatHMS(timeLeft * SECOND)}
                  </div>
               </div>
               <div className="divider dashed my10 mx-10" />
               <div className="row g5">
                  <div>{$t(L.AutoRenew)}</div>
                  <FloatingTip label={() => $t(L.AutoRenewDesc)}>
                     <div className="mi sm">info</div>
                  </FloatingTip>
                  <div className="f1" />
                  <Switch
                     checked={hasFlag(planet.flags, PlanetFlags.AutoRenewFriendship)}
                     onChange={() => {
                        planet.flags = toggleFlag(planet.flags, PlanetFlags.AutoRenewFriendship);
                        GameStateUpdated.emit();
                     }}
                  />
               </div>
            </>
         );
      }
   }

   let cannotDeclareFriendshipReason = "";

   if (planet.battleResult) {
      cannotDeclareFriendshipReason = $t(L.FriendshipInvalidDueToWar);
   }

   const warmongerPenalty = getWarmongerPenalty(G.save.state);
   const backstabberPenalty = getStat("Backstabber", G.save.state.stats);
   const totalCost = warmongerPenalty + backstabberPenalty + FriendshipBaseCost;
   return (
      <>
         <div className="panel">
            <div className="title">{$t(L.Cost)}</div>
            <div className="h5" />
            <FloatingTip label={() => <FriendshipCostComp />}>
               <div>
                  {totalCost} <TextureComp name="Others/Trophy16" className="inline-middle" /> {$t(L.VictoryPoint)}
               </div>
            </FloatingTip>
            <div className="divider my10 mx-10" />
            <div className="title">{$t(L.Rewards)}</div>
            <div className="h5" />
            {html(Bonus[planet.friendshipBonus].desc(G.runtime), { className: "render-html" })}
            <div className="divider my10 mx-10" />
            <div className="title">{$t(L.AbilityDuration)}</div>
            <div className="h5" />
            <div>
               {formatHM(FriendshipDurationSeconds * SECOND)} ({$t(L.Renewable)})
            </div>
         </div>
         <div className="h10" />
         <button
            disabled={
               !!cannotDeclareFriendshipReason ||
               !canSpendResource("VictoryPoint", totalCost, G.save.state.resources) ||
               getAvailableFriendship(G.save) <= 0
            }
            className="btn green w100"
            data-skip-sound
            onClick={(e) => {
               if (getAvailableFriendship(G.save) <= 0) {
                  playSound("error");
                  return;
               }

               if (!trySpendResource("VictoryPoint", totalCost, G.save.state.resources)) {
                  playSound("error");
                  return;
               }

               planet.friendshipTimeLeft = FriendshipDurationSeconds;
               const action = Bonus[planet.friendshipBonus].onStart;
               if (action) {
                  playSound("bling");
                  action(G.runtime, getElementCenter(e.target as HTMLElement));
               } else {
                  playSound("click");
               }
               planet.flags = setFlag(planet.flags, PlanetFlags.WasFriends);
               GameStateUpdated.emit();
            }}
         >
            <FloatingTip
               label={() => (
                  <>
                     <div className="text-red">{cannotDeclareFriendshipReason}</div>
                     <FriendshipCostComp />
                  </>
               )}
            >
               <div className="row g5">
                  <div className="mi sm">handshake</div>
                  <div>{$t(L.DeclareFriendship)}</div>
               </div>
            </FloatingTip>
         </button>
      </>
   );
}

function FriendshipCostComp(): React.ReactNode {
   const warmongerPenalty = getWarmongerPenalty(G.save.state);
   const backstabberPenalty = getStat("Backstabber", G.save.state.stats);
   const totalCost = warmongerPenalty + backstabberPenalty + FriendshipBaseCost;
   const victoryPoint = resourceOf("VictoryPoint", G.save.state.resources).current;
   return (
      <>
         <div>{$t(L.ToDeclareFriendshipTheFollowingResourcesAreRequired)}</div>
         <div className="h5"></div>
         <div className="flex-table mx-10">
            <ResourceRequirementComp
               name={$t(L.VictoryPoint)}
               desc={
                  <>
                     <div>
                        - {$t(L.BaseCost)}: {FriendshipBaseCost}
                     </div>
                     <div>
                        - {$t(L.WarmongerPenalty)}: {warmongerPenalty}
                     </div>
                     <div>
                        - {$t(L.BackstabberPenalty)}: {backstabberPenalty}
                     </div>
                  </>
               }
               required={-totalCost}
               current={victoryPoint}
               texture="Others/Trophy16"
            />
            <ResourceRequirementComp
               name={$t(L.FriendshipSlot)}
               required={-1}
               current={getAvailableFriendship(G.save)}
            />
         </div>
      </>
   );
}
