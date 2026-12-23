import { notifications } from "@mantine/notifications";
import { PatchNotesUrl } from "../game/definitions/Constant";
import type { GameOption } from "../game/GameOption";
import { getBuildNumber, getVersion } from "../game/Version";
import { openUrl } from "../rpc/SteamClient";
import { $t, L } from "../utils/i18n";
import { html } from "./components/RenderHTMLComp";
import { playClick } from "./Sound";

export function checkPatchNotes(options: GameOption): void {
   if (options.build === getBuildNumber()) {
      return;
   }
   options.build = getBuildNumber();
   const id = notifications.show({
      message: (
         <div
            className="pointer row"
            onClick={() => {
               playClick();
               openUrl(PatchNotesUrl);
               notifications.hide(id);
            }}
         >
            <div className="mi lg text-green">arrow_circle_up</div>
            {html($t(L.YouVeUpdatedToPatchClickHereToReadThePatchNotes$1, getVersion()), { className: "render-html" })}
         </div>
      ),
      position: "top-center",
      color: "green",
      withBorder: true,
      autoClose: false,
   });
}
