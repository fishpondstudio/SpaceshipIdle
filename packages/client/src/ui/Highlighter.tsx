import { getDefaultZIndex } from "@mantine/core";
import { useState } from "react";
import { RequestHighlighter } from "../game/Events";
import { useTypedEvent } from "../utils/Hook";

export function Highlighter(): React.ReactNode {
   const [style, setStyle] = useState<React.CSSProperties | undefined>();
   useTypedEvent(RequestHighlighter, (data) => {
      if (data) {
         const element = document.querySelector(data);
         if (element) {
            const rect = element.getBoundingClientRect();
            setStyle({
               top: rect.top - 2,
               left: rect.left - 2,
               width: rect.width + 4,
               height: rect.height + 4,
               zIndex: getDefaultZIndex("overlay") + 1,
            });
         }
      } else {
         setStyle(undefined);
      }
   });
   if (!style) {
      return null;
   }
   return <div className="element-highlighter" style={style} />;
}
