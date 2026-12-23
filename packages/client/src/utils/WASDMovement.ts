import { entriesOf } from "@project/shared/src/utils/Helper";
import { type IShortcutConfig, isShortcutEqual, makeShortcut } from "../game/Shortcut";
import type { Camera } from "./Camera";
import type { SceneLifecycle } from "./SceneLifecycle";

type Direction = "up" | "down" | "left" | "right";

export interface IWASDOptions {
   bindings: Record<Direction, IShortcutConfig>;
   speed: number;
   responsiveness: number;
}

const Directions = {
   up: { x: 0, y: -1 },
   down: { x: 0, y: 1 },
   left: { x: -1, y: 0 },
   right: { x: 1, y: 0 },
} as const satisfies Record<Direction, { x: number; y: number }>;

export class WASDMovement implements SceneLifecycle {
   private readonly keys = new Map<string, Direction>();
   private readonly velocity = { x: 0, y: 0 };

   constructor(
      private readonly camera: Camera,
      private readonly getOptions: () => IWASDOptions | undefined,
   ) {}

   private clear = (): void => {
      this.keys.clear();
      this.velocity.x = 0;
      this.velocity.y = 0;
   };

   private onKey = (e: KeyboardEvent): void => {
      const options = this.getOptions();
      if (!options) {
         this.clear();
         return;
      }
      const shortcut = makeShortcut(e);
      for (const [code, direction] of this.keys) {
         const binding = options.bindings[direction];
         // Pressing or releasing Ctrl, Shift... makes it a different shortcut
         if ((e.type === "keyup" && e.code === code) || !isShortcutEqual(binding, { ...shortcut, key: binding.key })) {
            this.keys.delete(code);
         }
      }
      if (e.type !== "keydown" || e.defaultPrevented) {
         return;
      }
      for (const [direction, binding] of entriesOf(options.bindings)) {
         if (isShortcutEqual(binding, shortcut)) {
            // A key that is held since before the scene opened does not move it
            if (!e.repeat) {
               this.keys.set(e.code, direction);
            }
            e.preventDefault();
            break;
         }
      }
   };

   public onEnable(): void {
      window.addEventListener("keydown", this.onKey);
      window.addEventListener("keyup", this.onKey);
      window.addEventListener("blur", this.clear);
      document.addEventListener("visibilitychange", this.clear);
      document.addEventListener("focusin", this.clear);
   }

   public onDisable(): void {
      window.removeEventListener("keydown", this.onKey);
      window.removeEventListener("keyup", this.onKey);
      window.removeEventListener("blur", this.clear);
      document.removeEventListener("visibilitychange", this.clear);
      document.removeEventListener("focusin", this.clear);
      this.clear();
   }

   public update(unscaled: number): void {
      const { keys, velocity } = this;
      if (keys.size === 0 && velocity.x === 0 && velocity.y === 0) {
         return;
      }
      const options = this.getOptions();
      if (!options) {
         this.clear();
         return;
      }
      let x = 0;
      let y = 0;
      for (const direction of new Set(keys.values())) {
         x += Directions[direction].x;
         y += Directions[direction].y;
      }
      const length = Math.hypot(x, y);
      if (length > 0) {
         x *= options.speed / length;
         y *= options.speed / length;
      }
      const smoothing = 1 - Math.exp(-options.responsiveness * unscaled);
      velocity.x += (x - velocity.x) * smoothing;
      velocity.y += (y - velocity.y) * smoothing;
      if (length === 0 && Math.hypot(velocity.x, velocity.y) < 1) {
         velocity.x = 0;
         velocity.y = 0;
         return;
      }
      this.camera.moveBy({ x: velocity.x * unscaled, y: velocity.y * unscaled });
   }
}
