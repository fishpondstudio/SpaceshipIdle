import type { IAABB } from "@project/shared/src/utils/AABB";
import { TypedEvent } from "@project/shared/src/utils/TypedEvent";

export const SetPopover = new TypedEvent<IPopover | undefined>();

export interface IPopover {
   rect: IAABB;
   content: React.ReactNode;
}
