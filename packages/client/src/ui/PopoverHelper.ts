import type { IAABB } from "@project/shared/src/utils/AABB";

export interface IPopover {
   rect: IAABB;
   content: React.ReactNode;
}
