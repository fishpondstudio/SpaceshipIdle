import { GameOptionFlag } from "@spaceship-idle/shared/src/game/GameOption";
import { GameState, GameStateFlags } from "@spaceship-idle/shared/src/game/GameState";
import { Runtime } from "@spaceship-idle/shared/src/game/logic/Runtime";
import { validateShip } from "@spaceship-idle/shared/src/game/logic/ValidateShip";
import { hasFlag, MINUTE, setFlag } from "@spaceship-idle/shared/src/utils/Helper";
import { CRTFilter } from "pixi-filters";
import { clientUpdate } from "./ClientUpdate";
import { GalaxyScene } from "./scenes/GalaxyScene";
import { ShipScene } from "./scenes/ShipScene";
import { PrestigeReason } from "./ui/PrestigeReason";
import { showPrestigeModal } from "./ui/ShowPrestigeModal";
import { G } from "./utils/Global";

export function startGameLoop(): void {
   let filter: CRTFilter | undefined;

   if (hasFlag(G.save.options.flag, GameOptionFlag.RetroFilter)) {
      filter = new CRTFilter();
      G.scene.root.filters = [filter];
   }

   if (!import.meta.env.DEV && !validateShip(G.save.state)) {
      G.save.state.flags = setFlag(G.save.state.flags, GameStateFlags.Incompatible);
   }

   G.runtime = new Runtime(G.save, new GameState());
   G.runtime.createXPTarget();

   G.pixi.ticker.add(() => {
      const unscaled = G.pixi.ticker.deltaMS / 1000;
      const dt = unscaled * G.speed;
      if (hasFlag(G.save.state.flags, GameStateFlags.Incompatible)) {
         showPrestigeModal(PrestigeReason.Incompatible);
         return;
      }

      G.runtime.tick(dt, G);
      G.scene.getCurrent(ShipScene)?.render(G.runtime, dt, G.runtime.battleTimer);
      G.scene.getCurrent(GalaxyScene)?.render(dt, unscaled);
      G.starfield.update();

      const now = Date.now();
      if (G.save.state.lastOnlineAt) {
         // Every frame has a small gap - only a long one means the game was closed or suspended
         const gap = now - G.save.state.lastOnlineAt;
         if (gap > MINUTE) {
            G.save.state.offlineTime += gap;
         }
      }
      G.save.state.lastOnlineAt = now;

      clientUpdate(unscaled);
      if (filter) {
         filter.time += unscaled * 5;
      }
   });
}
