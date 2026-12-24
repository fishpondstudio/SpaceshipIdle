import { showError } from "../game/logic/AlertLogic";
import { hideLoading, showLoading } from "./components/LoadingComp";
import { playSound } from "./Sound";

export async function replaceSaveAndReload(replace: () => Promise<void>): Promise<void> {
   showLoading();
   try {
      await replace();
   } catch (error) {
      hideLoading();
      playSound("error");
      showError(String(error));
      return;
   }
   window.location.reload();
}
