import type { ReactElement } from "react";

export interface PanelIdentity {
   readonly name: string;
}

export interface ModalOptions {
   /** Can be closed without completing it: by its close button, the shortcut or a click outside. Off by default */
   dismissible?: boolean;
   /** The id of the modal to take the place of. Nothing is shown if that modal has been closed in the meantime */
   replace?: number;
}

export interface ShowModalEvent extends ModalOptions {
   Component: PanelIdentity;
   content: ReactElement;
   id: number;
}

/** The id of the modal to close, or the top one if not set */
export type CloseModalEvent = number | undefined;
