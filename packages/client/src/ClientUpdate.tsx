import { MINUTE } from "@project/shared/src/utils/Helper";
import { ClientTickInterval } from "./game/definitions/Constant";
import { BattleType } from "./game/logic/BattleType";
import { ChooseElementModal } from "./ui/ChooseElementModal";
import { showPanel } from "./ui/common/ShowPanel";
import { isLoading } from "./ui/components/LoadingComp";
import { OfflineTimeModal } from "./ui/OfflineTimeModal";
import { tickActions } from "./utils/actions/ActionRuntime";
import { G } from "./utils/Global";
import { hasOpenModal } from "./utils/ModalManager";

let clientTimer = ClientTickInterval;

export function clientUpdate(dt: number): void {
   tickActions(dt);

   while (clientTimer >= ClientTickInterval) {
      clientTimer -= ClientTickInterval;
      update();
   }
   clientTimer += dt;
}

function update(): void {
   if (G.runtime.battleType !== BattleType.Peace) {
      return;
   }
   if (hasOpenModal() || isLoading()) {
      return;
   }
   const choice = G.save.data.elementChoices[0];
   if (choice) {
      showPanel(ChooseElementModal, { choice, permanent: false });
      return;
   }
   if (G.save.state.offlineTime > MINUTE) {
      showPanel(OfflineTimeModal, { offlineTime: G.save.state.offlineTime });
      return;
   }
}
