import type { IAABB } from "../utils/AABB";

export interface IPopover {
   rect: IAABB;
   content: React.ReactNode;
}
