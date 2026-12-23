import { Input, SegmentedControl, Select, Slider, Switch, TextInput } from "@mantine/core";
import { useForceUpdate } from "@mantine/hooks";
import { clearFlag, forEach, hasFlag, mapOf, noop, range, setFlag, toggleFlag } from "@project/shared/src/utils/Helper";
import { useState } from "react";
import MouseControl from "../assets/images/MouseControl.png";
import { DiscordUrl, SteamUrl, TranslationUrl } from "../game/definitions/Constant";
import { GameOptionUpdated, GameStateUpdated } from "../game/Events";
import { GameOptionFlag } from "../game/GameOption";
import { GameStateFlags } from "../game/GameState";
import { exportSave, importSave, pickSave, resetGame, saveGameStateToFile } from "../game/LoadSave";
import { showError } from "../game/logic/AlertLogic";
import { canShareKey, getShortcutKey, isShortcutEqual, makeShortcut, Shortcut } from "../game/Shortcut";
import { getVersion } from "../game/Version";
import { isSteam, openUrl, SteamClient } from "../rpc/SteamClient";
import { G } from "../utils/Global";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { ModalComp } from "../utils/ModalManager";
import { ChangeLanguageComp } from "./ChangeLanguageComp";
import { applyUiScale } from "./common/UIScaling";
import { FloatingTip } from "./components/FloatingTip";
import { html } from "./components/RenderHTMLComp";
import { replaceSaveAndReload } from "./ReplaceSave";
import { playSound } from "./Sound";

interface TabContent {
   content: () => React.ReactNode;
   name: () => string;
}

const Tabs = {
   General: { name: () => $t(L.TabGeneral), content: () => <GeneralTab /> },
   Shortcut: { name: () => $t(L.TabControl), content: () => <ShortcutTab /> },
} as const satisfies Record<string, TabContent>;

type Tab = keyof typeof Tabs;

export function GameSettingsModal(): React.ReactNode {
   refreshOnTypedEvent(GameOptionUpdated);
   refreshOnTypedEvent(GameStateUpdated);
   const [tab, setTab] = useState<Tab>("General");
   return (
      <ModalComp title={$t(L.GameSettings)}>
         <>
            <SegmentedControl
               className="p5 w100"
               style={{ background: "transparent" }}
               data={mapOf(Tabs as Record<string, TabContent>, (k, v) => ({ label: v.name(), value: k }))}
               onChange={(value) => setTab(value as Tab)}
               value={tab}
            />
            <div className="divider" />
            <div className="m10">{Tabs[tab].content()}</div>
         </>
      </ModalComp>
   );
}

function GeneralTab(): React.ReactNode {
   return (
      <>
         <ChangeLanguageComp />
         <div className="row g5 text-sm text-space mt10 fstart pointer" onClick={() => openUrl(TranslationUrl)}>
            <div className="mi sm">open_in_new</div>
            <div>{$t(L.HelpImproveTranslation)}</div>
         </div>
         <div className="divider my10 mx-10" />
         <div className="text-sm text-dimmed mb5">{$t(L.SpaceshipName)}</div>
         <TextInput
            className="f1"
            value={G.save.state.name}
            onChange={(e) => {
               G.save.state.name = e.target.value;
               GameStateUpdated.emit();
            }}
         />
         <div className="divider my10 mx-10" />
         <div className="row">
            <div>{$t(L.HideXpProductionPerCycle)}</div>
            <FloatingTip label={() => $t(L.HideXpProductionPerCycleDesc)}>
               <div className="mi sm text-space">info</div>
            </FloatingTip>
            <div className="f1" />
            <Switch
               checked={hasFlag(G.save.options.flag, GameOptionFlag.HideXPText)}
               onChange={(e) => {
                  G.save.options.flag = e.target.checked
                     ? setFlag(G.save.options.flag, GameOptionFlag.HideXPText)
                     : clearFlag(G.save.options.flag, GameOptionFlag.HideXPText);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="h10" />
         <div className="row">
            <div>{$t(L.CooldownIndicatorOutsideBattle)}</div>
            <FloatingTip label={() => $t(L.CooldownIndicatorOutsideBattleTooltip)}>
               <div className="mi sm text-space">info</div>
            </FloatingTip>
            <div className="f1" />
            <Switch
               checked={hasFlag(G.save.options.flag, GameOptionFlag.CooldownIndicatorOutsideBattle)}
               onChange={(e) => {
                  G.save.options.flag = e.target.checked
                     ? setFlag(G.save.options.flag, GameOptionFlag.CooldownIndicatorOutsideBattle)
                     : clearFlag(G.save.options.flag, GameOptionFlag.CooldownIndicatorOutsideBattle);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="h10" />
         <div className="row">
            <div>{$t(L.DisableWeaponFireAnimation)}</div>
            <div className="f1" />
            <Switch
               checked={hasFlag(G.save.options.flag, GameOptionFlag.DisableWeaponFireAnimation)}
               onChange={(e) => {
                  G.save.options.flag = e.target.checked
                     ? setFlag(G.save.options.flag, GameOptionFlag.DisableWeaponFireAnimation)
                     : clearFlag(G.save.options.flag, GameOptionFlag.DisableWeaponFireAnimation);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="divider my10 mx-10" />
         <div className="row">
            <div>{$t(L.RetroFilter)}</div>
            <FloatingTip label={() => $t(L.RequireGameRestart)}>
               <div className="mi sm text-space">info</div>
            </FloatingTip>
            <div className="f1" />
            <Switch
               checked={hasFlag(G.save.options.flag, GameOptionFlag.RetroFilter)}
               onChange={(e) => {
                  G.save.options.flag = e.target.checked
                     ? setFlag(G.save.options.flag, GameOptionFlag.RetroFilter)
                     : clearFlag(G.save.options.flag, GameOptionFlag.RetroFilter);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="h10"></div>
         <div className="row">
            <div>{$t(L.NebulaStrength)}</div>
            <FloatingTip label={() => $t(L.NebulaStrengthTooltip)}>
               <div className="mi sm text-space">info</div>
            </FloatingTip>
            <div className="f1" />
            <Slider
               w="50%"
               value={G.save.options.nebulaStrength}
               onChange={(v) => {
                  G.save.options.nebulaStrength = v;
                  GameOptionUpdated.emit();
               }}
               min={0}
               max={1}
               step={0.1}
            />
         </div>
         <div className="h10"></div>
         <div className="row">
            <div>{$t(L.SoundVolume)}</div>
            <div className="f1" />
            <Slider
               w="50%"
               value={G.save.options.volume}
               onChange={(v) => {
                  G.save.options.volume = v;
                  GameOptionUpdated.emit();
               }}
               min={0}
               max={1}
               step={0.1}
            />
         </div>
         <div className="h10"></div>
         <div className="row">
            <div className="f1">{$t(L.UiScale)}</div>
            <Select
               w={100}
               checkIconPosition="right"
               allowDeselect={false}
               data={range(7, 14).map((v) => ({ label: `${v * 10}%`, value: String(v / 10) }))}
               value={String(G.save.options.uiScale)}
               onChange={(value) => {
                  G.save.options.uiScale = Number(value);
                  applyUiScale(G.save.options.uiScale);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="h10"></div>
         <div className="row">
            <div>{$t(L.AlwaysShowChat)}</div>
            <FloatingTip label={() => $t(L.AlwaysShowChatDesc)}>
               <div className="mi sm text-space">info</div>
            </FloatingTip>
            <div className="f1" />
            <Switch
               checked={hasFlag(G.save.options.flag, GameOptionFlag.AlwaysShowChat)}
               onChange={(e) => {
                  G.save.options.flag = e.target.checked
                     ? setFlag(G.save.options.flag, GameOptionFlag.AlwaysShowChat)
                     : clearFlag(G.save.options.flag, GameOptionFlag.AlwaysShowChat);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="h10" />
         <div className="row">
            <div className="f1">{$t(L.ShowTutorial)}</div>
            <Switch
               checked={hasFlag(G.save.state.flags, GameStateFlags.ShowTutorial)}
               onChange={(e) => {
                  G.save.state.flags = e.target.checked
                     ? setFlag(G.save.state.flags, GameStateFlags.ShowTutorial)
                     : clearFlag(G.save.state.flags, GameStateFlags.ShowTutorial);
                  GameStateUpdated.emit();
               }}
            />
         </div>
         <div className="h10" />
         <div className="row">
            <div>{$t(L.HideSteamIcon)}</div>
            <div className="mi sm text-space pointer" onClick={() => openUrl(SteamUrl)}>
               open_in_new
            </div>
            <div className="f1" />
            <Switch
               checked={hasFlag(G.save.options.flag, GameOptionFlag.HideSteamIcon)}
               onChange={(e) => {
                  G.save.options.flag = e.target.checked
                     ? setFlag(G.save.options.flag, GameOptionFlag.HideSteamIcon)
                     : clearFlag(G.save.options.flag, GameOptionFlag.HideSteamIcon);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="h10" />
         <div className="row">
            <div>{$t(L.HideDiscordIcon)}</div>
            <div className="mi sm text-space pointer" onClick={() => openUrl(DiscordUrl)}>
               open_in_new
            </div>
            <div className="f1" />
            <Switch
               checked={hasFlag(G.save.options.flag, GameOptionFlag.HideDiscordIcon)}
               onChange={(e) => {
                  G.save.options.flag = e.target.checked
                     ? setFlag(G.save.options.flag, GameOptionFlag.HideDiscordIcon)
                     : clearFlag(G.save.options.flag, GameOptionFlag.HideDiscordIcon);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="divider dashed my10 mx-10" />
         <div className="row">
            <div className="f1">{$t(L.HardReset)}</div>
            <button className="btn red text-sm" onClick={() => replaceSaveAndReload(resetGame)}>
               {$t(L.HardReset)}
            </button>
            <button
               className="btn text-sm"
               onClick={() => {
                  saveGameStateToFile(G.save.state);
               }}
            >
               {$t(L.ExportSpaceship)}
            </button>
         </div>
         <div className="h10" />
         <div className="row">
            <div className="f1">{$t(L.SaveFile)}</div>
            <button className="btn text-sm" onClick={importSaveFile}>
               {$t(L.Import)}
            </button>
            <button className="btn text-sm" onClick={exportSave}>
               {$t(L.Export)}
            </button>
         </div>
         {isSteam() ? (
            <>
               <div className="h10" />
               <div className="row">
                  <div className="f1">{$t(L.FullScreen)}</div>
                  <button className="btn text-sm" onClick={() => SteamClient.enterFullScreen()}>
                     {$t(L.EnterFullScreen)}
                  </button>
                  <button className="btn text-sm" onClick={() => SteamClient.exitFullScreen()}>
                     {$t(L.ExitFullScreen)}
                  </button>
               </div>
            </>
         ) : null}
         <div className="divider my10 mx-10" />
         <div className="text-center text-sm text-dimmed">{html($t(L.VersionNumber$1, getVersion()))}</div>
      </>
   );
}

async function importSaveFile(): Promise<void> {
   try {
      const data = await pickSave();
      if (data) {
         await replaceSaveAndReload(() => importSave(data));
      }
   } catch (error) {
      playSound("error");
      showError(error instanceof Error ? error.message : String(error));
   }
}

function ShortcutTab(): React.ReactNode {
   const forceUpdate = useForceUpdate();
   return (
      <>
         <div className="text-dimmed panel p5 text-sm row">
            <img className="br5" src={MouseControl} style={{ width: "18rem" }} />
            <div>
               {html($t(L.TutorialAdvancedGameControlContent), { className: "render-html" })}
               <div className="h10" />
               {html($t(L.AdvancedGameControlContent), { className: "render-html" })}
            </div>
         </div>
         {mapOf(G.save.options.shortcuts, (shortcut, config) => {
            if (!Shortcut[shortcut]) {
               delete G.save.options.shortcuts[shortcut];
               return null;
            }
            return (
               <div className="row my10" key={shortcut}>
                  <div className="f1">{Shortcut[shortcut]()}</div>
                  <Input
                     classNames={{ wrapper: "f1", input: "text-right" }}
                     value={getShortcutKey(config)}
                     onChange={noop}
                     onKeyDown={(e) => {
                        e.preventDefault();
                        if (
                           (e.ctrlKey && e.key === "Control") ||
                           (e.shiftKey && e.key === "Shift") ||
                           (e.altKey && e.key === "Alt") ||
                           (e.metaKey && e.key === "Meta")
                        ) {
                           return;
                        }
                        const config = makeShortcut(e);
                        forEach(G.save.options.shortcuts, (k, cfg) => {
                           if (isShortcutEqual(cfg, config) && !canShareKey(k, shortcut)) {
                              G.save.options.shortcuts[k] = {
                                 ctrl: false,
                                 shift: false,
                                 alt: false,
                                 meta: false,
                                 key: "",
                              };
                           }
                        });
                        G.save.options.shortcuts[shortcut] = config;
                        (e.target as HTMLInputElement).value = getShortcutKey(config);
                        GameOptionUpdated.emit();
                        forceUpdate();
                     }}
                  />
               </div>
            );
         })}
         <div className="divider my10 mx-10" />
         <div className="row my10">
            <div>{$t(L.MovementSpeed)}</div>
            <FloatingTip label={() => $t(L.MovementSpeedDesc)}>
               <div className="mi sm text-space">info</div>
            </FloatingTip>
            <div className="f1" />
            <Slider
               w="50%"
               value={G.save.options.wasdMovementSpeed}
               onChange={(v) => {
                  G.save.options.wasdMovementSpeed = v;
                  GameOptionUpdated.emit();
               }}
               min={100}
               max={2000}
               step={100}
            />
         </div>
         <div className="row my10">
            <div>{$t(L.MovementResponsiveness)}</div>
            <FloatingTip label={() => $t(L.MovementResponsivenessDesc)}>
               <div className="mi sm text-space">info</div>
            </FloatingTip>
            <div className="f1" />
            <Slider
               w="50%"
               value={G.save.options.wasdMovementResponsiveness}
               onChange={(v) => {
                  G.save.options.wasdMovementResponsiveness = v;
                  GameOptionUpdated.emit();
               }}
               min={1}
               max={30}
               step={1}
            />
         </div>
         <div className="row my10">
            <div>{$t(L.EdgePan)}</div>
            <FloatingTip label={() => $t(L.EdgePanDesc)}>
               <div className="mi sm text-space">info</div>
            </FloatingTip>
            <div className="f1" />
            <Switch
               checked={hasFlag(G.save.options.flag, GameOptionFlag.EdgePan)}
               onChange={() => {
                  G.save.options.flag = toggleFlag(G.save.options.flag, GameOptionFlag.EdgePan);
                  GameOptionUpdated.emit();
               }}
            />
         </div>
         <div className="row my10">
            <div>{$t(L.EdgePanSize)}</div>
            <div className="f1" />
            <Slider
               w="50%"
               value={G.save.options.edgePanSize}
               onChange={(v) => {
                  G.save.options.edgePanSize = v;
                  GameOptionUpdated.emit();
               }}
               min={5}
               max={100}
               step={5}
            />
         </div>
      </>
   );
}
