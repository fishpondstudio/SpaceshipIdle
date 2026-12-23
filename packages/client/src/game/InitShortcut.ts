import { forEach } from "@project/shared/src/utils/Helper";
import { tryDismissSidebar } from "../ui/common/SidebarManager";
import { isLoading } from "../ui/components/LoadingComp";
import { G } from "../utils/Global";
import { hasOpenModal, tryDismissTopModal } from "../utils/ModalManager";
import { CurrentShortcuts } from "./Events";
import { isShortcutEqual, makeShortcut } from "./Shortcut";

export function initShortcut(): void {
   // Capture, so that this sees which dropdowns are open before the key closes them
   window.addEventListener("keydown", onKeydown, { capture: true });

   CurrentShortcuts.set("CloseOpenModal", (e) => {
      if (e.repeat) {
         return;
      }
      tryDismissTopModal() || hasOpenModal() || tryDismissSidebar();
   });
}

function onKeydown(e: KeyboardEvent): void {
   if (isLoading() || usesKeyboard(e.target)) {
      return;
   }
   const shortcut = makeShortcut(e);
   forEach(G.save.options.shortcuts, (key, config) => {
      if (!isShortcutEqual(config, shortcut)) {
         return;
      }
      if (key !== "CloseOpenModal" && hasOpenModal()) {
         return;
      }
      CurrentShortcuts.get(key)?.(e);
   });
}

function usesKeyboard(target: EventTarget | null): boolean {
   if (!(target instanceof HTMLElement)) {
      return false;
   }
   if (target instanceof HTMLTextAreaElement || target.isContentEditable) {
      return true;
   }
   if (target instanceof HTMLInputElement && (!target.type || target.type === "text")) {
      // The input of a `Select` is read-only and keeps the focus after choosing
      return !target.readOnly || "expanded" in target.dataset;
   }
   return !!target.closest(".mantine-Menu-dropdown, .mantine-Popover-dropdown");
}
