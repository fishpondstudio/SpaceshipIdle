import { TypedEvent } from "@project/shared/src/utils/TypedEvent";
import type { ReactElement, ReactNode } from "react";
import type { CloseModalEvent, ShowModalEvent } from "../ui/common/PanelTypes";
import type { IPopover } from "../ui/PopoverHelper";
import type { Shortcut } from "./Shortcut";

// GameState
export const GameOptionUpdated = new TypedEvent<void>();
export const GameStateUpdated = new TypedEvent<void>();

// UI
export const OnLanguageChanged = new TypedEvent<void>();
export const OnSceneSwitched = new TypedEvent<void>();
export const RefreshTechTree = new TypedEvent<void>();
export const ShowModal = new TypedEvent<ShowModalEvent>();
export const CloseModal = new TypedEvent<CloseModalEvent>();
export const UpdateSidebar = new TypedEvent<ReactElement>();
export const ToggleSidebar = new TypedEvent<boolean>();
export const SetPopover = new TypedEvent<IPopover | undefined>();
export const SetLoading = new TypedEvent<boolean>();
export const UpdateFullScreen = new TypedEvent<ReactNode>();
/** CSS selector of the element to highlight */
export const RequestHighlighter = new TypedEvent<string | null>();
export const CurrentShortcuts = new Map<Shortcut, (event: KeyboardEvent) => void>();
