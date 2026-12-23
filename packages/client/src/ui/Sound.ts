import { sound } from "@pixi/sound";
import { forEach } from "@project/shared/src/utils/Helper";
import bling from "../assets/sounds/bling.mp3";
import click from "../assets/sounds/click.mp3";
import error from "../assets/sounds/error.mp3";
import upgrade from "../assets/sounds/upgrade.mp3";
import { G } from "../utils/Global";

const SoundClips = {
   bling,
   click,
   error,
   upgrade,
} as const satisfies Record<string, string>;

export type SoundClip = keyof typeof SoundClips;

export function loadSounds(): void {
   forEach(SoundClips, (key, value) => {
      sound.add(key, value);
   });
   document.addEventListener("click", playClickSound, { capture: true });
}

export function playSound(clip: SoundClip): void {
   if (!G.save) return;
   sound.play(clip, { volume: G.save.options.volume });
}

/** Everything with a pointer cursor makes a click sound. `data-skip-sound` is for elements that play their own */
function playClickSound(e: MouseEvent): void {
   if (
      e.target instanceof Element &&
      getComputedStyle(e.target).cursor.includes("pointer") &&
      !e.target.closest("[data-skip-sound]")
   ) {
      playSound("click");
   }
}
