import { CloseButton, ScrollArea } from "@mantine/core";
import { hideSidebar } from "../common/SidebarManager";

export function SidebarComp({
   title,
   children,
}: React.PropsWithChildren<{ title: React.ReactNode }>): React.ReactElement {
   return (
      <div
         className="sf-frame"
         style={{
            margin: "4.2rem 1rem 1rem 1rem",
            height: "calc(100% - 7rem)",
            display: "flex",
            flexDirection: "column",
         }}
      >
         <div className="row m10">
            <div className="f1">{title}</div>
            <CloseButton onClick={hideSidebar} />
         </div>
         <div className="divider" />
         <ScrollArea scrollbars="y" className="f1">
            {children}
         </ScrollArea>
      </div>
   );
}
