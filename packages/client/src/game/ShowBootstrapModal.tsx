import { ChooseElementModal } from "../ui/ChooseElementModal";
import { showPanel } from "../ui/common/ShowPanel";
import { NewPlayerModal } from "../ui/NewPlayerModal";
import type { SaveGame } from "./GameState";

export function showBootstrapModal(save: SaveGame, isNewPlayer: boolean): void {
   if (isNewPlayer) {
      showPanel(NewPlayerModal, {});
      return;
   }

   if (save.data.permanentElementChoices.length > 0) {
      showPanel(ChooseElementModal, { choice: save.data.permanentElementChoices[0], permanent: true });
      return;
   }
}
