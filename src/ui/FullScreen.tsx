import { useState } from "react";
import { UpdateFullScreen } from "../game/Events";
import { useTypedEvent } from "../utils/Hook";

export function setFullScreen(content: React.ReactNode) {
   UpdateFullScreen.emit(content);
}

export function FullScreen(): React.ReactNode {
   const [fullScreen, setFullScreen] = useState<React.ReactNode>();
   useTypedEvent(UpdateFullScreen, setFullScreen);
   return fullScreen;
}
