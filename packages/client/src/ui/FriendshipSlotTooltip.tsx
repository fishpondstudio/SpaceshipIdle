import { formatDelta } from "@project/shared/src/utils/Helper";
import { getMaxFriendship } from "../game/logic/GalaxyLogic";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { html } from "./components/RenderHTMLComp";

export function FriendshipSlotTooltip(): React.ReactNode {
   const [maxFriendship, friendshipDetail] = getMaxFriendship(G.save.state);
   return (
      <>
         {html($t(L.YouCanHave$1FriendshipSlotsHTML, maxFriendship))}
         <div className="h5" />
         <div className="flex-table mx-10">
            {friendshipDetail.map((detail) => (
               <div className="row" key={detail.name}>
                  <div className="f1">{detail.name}</div>
                  <div>{formatDelta(detail.value)}</div>
               </div>
            ))}
         </div>
      </>
   );
}
