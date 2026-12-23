import { hasFlag } from "@project/shared/src/utils/Helper";
import { GameOptionFlag } from "../game/GameOption";
import { usesKeyboard } from "../game/InitShortcut";
import { isLoading } from "../ui/components/LoadingComp";
import type { IEdgePanOptions } from "../utils/EdgePanMovement";
import { G } from "../utils/Global";
import { hasOpenModal } from "../utils/ModalManager";
import type { IWASDOptions } from "../utils/WASDMovement";

function isMovementBlocked(): boolean {
   return document.hidden || hasOpenModal() || isLoading() || usesKeyboard(document.activeElement);
}

export function getWASDOptions(): IWASDOptions | undefined {
   if (isMovementBlocked()) {
      return undefined;
   }
   const { shortcuts, wasdMovementSpeed, wasdMovementResponsiveness } = G.save.options;
   return {
      bindings: {
         up: shortcuts.MoveMapUp,
         down: shortcuts.MoveMapDown,
         left: shortcuts.MoveMapLeft,
         right: shortcuts.MoveMapRight,
      },
      speed: wasdMovementSpeed,
      responsiveness: wasdMovementResponsiveness,
   };
}

export function getEdgePanOptions(): IEdgePanOptions | undefined {
   if (!hasFlag(G.save.options.flag, GameOptionFlag.EdgePan) || isMovementBlocked()) {
      return undefined;
   }
   return { edgeSize: G.save.options.edgePanSize, speed: G.save.options.wasdMovementSpeed };
}
