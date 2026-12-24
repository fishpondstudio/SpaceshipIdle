import type { ComponentProps, ElementType } from "react";
import { ShowModal, UpdateSidebar } from "../../game/Events";
import type { ModalOptions, PanelIdentity } from "./PanelTypes";

let nextModalId = 0;

/** Where a component is shown depends on how its name ends: `Modal`, `SingletonModal` (opens only once) or `Page` */
export function showPanel<Component extends ElementType & PanelIdentity>(
   Component: Component,
   props: NoInfer<ComponentProps<Component>>,
   options?: ModalOptions,
): void {
   const Panel = Component as ElementType;
   const content = <Panel {...props} />;
   const name = Component.name;
   if (name.endsWith("Modal")) {
      ShowModal.emit({ ...options, Component, id: ++nextModalId, content });
      return;
   }
   if (name.endsWith("Page")) {
      UpdateSidebar.emit(content);
      return;
   }
   throw new Error(`showPanel: unknown panel type: ${name}`);
}
