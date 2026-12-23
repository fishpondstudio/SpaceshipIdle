import { Transition } from "@mantine/core";
import { useState } from "react";
import { ToggleSidebar, UpdateSidebar } from "../../game/Events";
import { useTypedEvent } from "../../utils/Hook";

let isOpen = false;

export function isSidebarOpen(): boolean {
   return isOpen;
}

export function tryDismissSidebar(): boolean {
   if (!isOpen) {
      return false;
   }
   hideSidebar();
   return true;
}

export function hideSidebar(): void {
   ToggleSidebar.emit(false);
}

export function Sidebar(): React.ReactNode {
   const [sidebar, setSidebar] = useState<React.ReactNode>();
   const [mounted, setMounted] = useState(false);
   useTypedEvent(UpdateSidebar, (e) => {
      isOpen = true;
      setSidebar(e);
      setMounted(true);
   });
   useTypedEvent(ToggleSidebar, (open) => {
      isOpen = open;
      setMounted(open);
   });
   return (
      <Transition
         mounted={mounted}
         transition="fade-left"
         onExited={() => {
            setSidebar(null);
         }}
      >
         {(styles) => (
            <div
               style={{
                  ...styles,
                  width: "40rem",
                  position: "absolute",
                  top: 0,
                  right: 0,
                  bottom: 0,
               }}
            >
               {sidebar}
            </div>
         )}
      </Transition>
   );
}
