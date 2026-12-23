import { hasFlag } from "@project/shared/src/utils/Helper";
import { memo } from "react";
import Discord from "../assets/images/Discord.svg";
import Steam from "../assets/images/Steam.svg";
import { DiscordUrl, SteamUrl } from "../game/definitions/Constant";
import { GameOptionFlag } from "../game/GameOption";
import { openUrl } from "../rpc/SteamClient";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { FloatingTip } from "./components/FloatingTip";

export function TopRightPanel(): React.ReactNode {
   const options = G.save.options;
   return (
      <div className="top-right-panel">
         <SteamComp show={!hasFlag(options.flag, GameOptionFlag.HideSteamIcon)} />
         <DiscordComp show={!hasFlag(options.flag, GameOptionFlag.HideDiscordIcon)} />
      </div>
   );
}

function _DiscordComp({ show }: { show: boolean }): React.ReactNode {
   if (!show) return null;
   return (
      <FloatingTip label={() => $t(L.JoinDiscord)}>
         <img src={Discord} style={{ display: "block", height: "2rem" }} onClick={() => openUrl(DiscordUrl)} />
      </FloatingTip>
   );
}

export const DiscordComp = memo(_DiscordComp, (prev, next) => prev.show === next.show);

function _SteamComp({ show }: { show: boolean }): React.ReactNode {
   if (!show) return null;
   return (
      <FloatingTip label={() => $t(L.WishlistFullGame)}>
         <img src={Steam} style={{ display: "block", height: "2rem" }} onClick={() => openUrl(SteamUrl)} />
      </FloatingTip>
   );
}

export const SteamComp = memo(_SteamComp, (prev, next) => prev.show === next.show);
