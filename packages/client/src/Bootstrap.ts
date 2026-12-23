import { forEach, setFlag, sizeOf } from "@project/shared/src/utils/Helper";
import * as Sentry from "@sentry/browser";
import { Assets, BitmapFont, SCALE_MODES, type Spritesheet, type TextStyleFontWeight, type Texture } from "pixi.js";
import { FontFaces, Fonts } from "./assets";
import { checkBuildingTextures } from "./CheckBuildingTextures";
import { startGameLoop } from "./GameLoop";
import { addDebugFunctions } from "./game/AddDebugFunctions";
import { Augments } from "./game/definitions/Augments";
import { SentryDSN } from "./game/definitions/Constant";
import { GameOptionUpdated } from "./game/Events";
import { GameStateFlags, initSaveGame, SaveGame } from "./game/GameState";
import { initShortcut } from "./game/InitShortcut";
import { autoSave, loadGame, startSaving } from "./game/LoadSave";
import { addResource } from "./game/logic/ResourceLogic";
import { showBootstrapModal } from "./game/ShowBootstrapModal";
import { getVersion } from "./game/Version";
import { loadGameScene } from "./LoadGameScene";
import { isSteam } from "./rpc/SteamClient";
import { subscribeToEvents } from "./SubscribeToEvents";
import { Starfield } from "./scenes/Starfield";
import { checkPatchNotes } from "./ui/CheckPatchNotes";
import { applyUiScale } from "./ui/common/UIScaling";
import { hideLoading } from "./ui/components/LoadingComp";
import { showLoadErrorModal } from "./ui/LoadErrorModal";
import { loadSounds } from "./ui/Sound";
import { G, setLanguage } from "./utils/Global";
import { SceneManager } from "./utils/SceneManager";

export async function bootstrap(): Promise<void> {
   initErrorTracking();
   console.time("Load Assets");
   FontFaces.forEach((f) => {
      document.fonts.add(f);
   });
   await Promise.all([Assets.init({ manifest: "./manifest.json" }), ...FontFaces.map((f) => f.load())]);
   console.timeEnd("Load Assets");
   console.time("Load Font");
   FontFaces.forEach((f) => {
      BitmapFont.from(
         f.family + (f.weight === "normal" ? "" : "Bold"),
         Object.assign(
            {
               fill: "#ffffff",
               fontSize: 64,
               fontFamily: f.family,
               fontWeight: f.weight as TextStyleFontWeight,
            },
            f.family === Fonts.SpaceshipIdle
               ? {
                    dropShadow: true,
                    dropShadowAlpha: 0.75,
                    dropShadowColor: "#000000",
                    dropShadowAngle: Math.PI / 6,
                    dropShadowBlur: 0,
                    dropShadowDistance: 3,
                 }
               : {},
         ),
         { chars: BitmapFont.ASCII, resolution: 2, padding: 8 },
      );
   });
   console.timeEnd("Load Font");

   console.time("Load Sprites");
   const textures: Map<string, Texture> = new Map();
   const atlasUrl: Map<string, string> = new Map();

   const bundle = await Assets.load<Spritesheet>("atlas");
   forEach(bundle.textures, (path, texture) => {
      textures.set(String(path), texture);
      atlasUrl.set(String(path), bundle.data.meta.image!);
   });

   const pixelBundle = await Assets.load<Spritesheet>("pixel");
   forEach(pixelBundle.textures, (path, texture) => {
      textures.set(String(path), texture);
      atlasUrl.set(String(path), pixelBundle.data.meta.image!);
      texture.baseTexture.scaleMode = SCALE_MODES.NEAREST;
   });

   G.textures = textures;
   G.atlasUrl = atlasUrl;
   console.timeEnd("Load Sprites");

   G.scene = new SceneManager({ app: G.pixi, textures });
   G.starfield = G.scene.root.addChild(new Starfield());

   subscribeToEvents();

   const result = await loadGame();
   if (result.status === "error") {
      console.error(result.error);
      showLoadErrorModal(result.error, result.raw);
      hideLoading();
      return;
   }

   const isNewPlayer = result.status === "missing";
   if (result.status === "found") {
      G.save = result.save;
      console.assert(
         G.save.data.galaxy.starSystems.length === sizeOf(Augments),
         `Augment Size = ${sizeOf(Augments)}, Galaxy Size = ${G.save.data.galaxy.starSystems.length}`,
      );
   } else {
      G.save = new SaveGame();
      initSaveGame(G.save);
      G.save.state.flags = setFlag(G.save.state.flags, GameStateFlags.ShowTutorial);
      addResource("Warp", 60 * 5, G.save.state.resources);
   }

   checkPatchNotes(G.save.options);
   setLanguage(G.save.options.language);
   applyUiScale(G.save.options.uiScale);
   loadSounds();
   addDebugFunctions();
   initShortcut();
   checkBuildingTextures();
   loadGameScene();
   startGameLoop();
   GameOptionUpdated.emit();
   showBootstrapModal(G.save, isNewPlayer);
   hideLoading();

   startSaving();
   setInterval(autoSave, isSteam() ? 60_000 : 10_000);
   document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
         autoSave();
      }
   });
}

function initErrorTracking(): void {
   if (import.meta.env.DEV) {
      return;
   }
   Sentry.init({
      dsn: SentryDSN,
      sendDefaultPii: true,
      release: getVersion(),
   });
}
