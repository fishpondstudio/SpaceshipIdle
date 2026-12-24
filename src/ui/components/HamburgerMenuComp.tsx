import { Menu } from "@mantine/core";
import { memo } from "react";
import { PatchNotesUrl } from "../../game/definitions/Constant";
import { OnLanguageChanged } from "../../game/Events";
import { openUrl } from "../../rpc/SteamClient";
import { refreshOnTypedEvent } from "../../utils/Hook";
import { $t, L } from "../../utils/i18n";
import { AlertPage } from "../AlertPage";
import { showPanel } from "../common/ShowPanel";
import { GameSettingsModal } from "../GameSettingsModal";
import { PrestigeModal } from "../PrestigeModal";
import { PrestigeReason } from "../PrestigeReason";
import { ShipBlueprintModal } from "../ShipBlueprintModal";
import { WeaponListModal } from "../WeaponListModal";
import { TextureComp } from "./TextureComp";

export function _HamburgerMenuComp(): React.ReactNode {
   refreshOnTypedEvent(OnLanguageChanged);
   return (
      <Menu position="bottom-start">
         <Menu.Target>
            <div className="cc pointer" style={{ width: "4.4rem" }}>
               <TextureComp name="Others/Menu24" />
            </div>
         </Menu.Target>
         <Menu.Dropdown className="sf-frame">
            <Menu.Item
               leftSection={<div className="mi">published_with_changes</div>}
               onClick={() => {
                  showPanel(PrestigeModal, { reason: PrestigeReason.None }, { dismissible: true });
               }}
            >
               {$t(L.Prestige)}
            </Menu.Item>
            <Menu.Item
               leftSection={<div className="mi">grid_view</div>}
               onClick={() => {
                  showPanel(ShipBlueprintModal, {}, { dismissible: true });
               }}
            >
               {$t(L.ShipBlueprint)}
            </Menu.Item>
            <Menu.Item
               leftSection={<div className="mi">event_note</div>}
               onClick={() => {
                  showPanel(AlertPage, {});
               }}
            >
               {$t(L.EventLog)}
            </Menu.Item>
            <Menu.Item
               leftSection={<div className="mi">menu_book</div>}
               onClick={() => {
                  showPanel(WeaponListModal, {}, { dismissible: true });
               }}
            >
               {$t(L.WeaponList)}
            </Menu.Item>
            <Menu.Item
               leftSection={<div className="mi">settings</div>}
               onClick={() => {
                  showPanel(GameSettingsModal, {}, { dismissible: true });
               }}
            >
               {$t(L.GameSettings)}
            </Menu.Item>
            <Menu.Item
               leftSection={<div className="mi">article</div>}
               onClick={() => {
                  openUrl(PatchNotesUrl);
               }}
            >
               {$t(L.PatchNotes)}
            </Menu.Item>
         </Menu.Dropdown>
      </Menu>
   );
}

export const HamburgerMenuComp = memo(_HamburgerMenuComp);
