import { type DependencyList, useEffect } from "react";
import { CurrentShortcuts } from "../game/Events";
import type { Shortcut } from "../game/Shortcut";

export const useShortcut = (shortcut: Shortcut, callback: (event: KeyboardEvent) => void, deps: DependencyList) => {
   useEffect(() => {
      CurrentShortcuts.set(shortcut, callback);
      return () => {
         CurrentShortcuts.delete(shortcut);
      };
   }, [shortcut, callback, ...deps]);
};
