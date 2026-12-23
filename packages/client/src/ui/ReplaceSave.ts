import { showError } from "../game/logic/AlertLogic";
import { hideLoading, showLoading } from "./components/LoadingComp";
import { playError } from "./Sound";

export async function replaceSaveAndReload(replace: () => Promise<void>): Promise<void> {
   showLoading();
   try {
      await replace();
   } catch (error) {
      hideLoading();
      playError();
      showError(String(error));
      return;
   }
   window.location.reload();
}
