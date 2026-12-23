import { hasOpenModal } from "../utils/ModalManager";
import { showPanel } from "./common/ShowPanel";
import { PrestigeModal } from "./PrestigeModal";
import type { PrestigeReason } from "./PrestigeReason";

export function showPrestigeModal(reason: PrestigeReason) {
   if (!hasOpenModal()) {
      showPanel(PrestigeModal, { reason });
   }
}
