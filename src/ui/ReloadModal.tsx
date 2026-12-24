import { $t, L } from "../utils/i18n";
import { ModalComp } from "../utils/ModalManager";
import { showPanel } from "./common/ShowPanel";
import { hideLoading } from "./components/LoadingComp";
import { playSound } from "./Sound";

/** For when the game in memory can no longer be trusted. Saving has to be stopped before */
export function showReloadModal(error: unknown): void {
   console.error(error);
   playSound("error");
   hideLoading();
   showPanel(ReloadSingletonModal, { error });
}

function ReloadSingletonModal({ error }: { error: unknown }): React.ReactNode {
   return (
      <ModalComp size="sm" title={$t(L.ReloadLastSave)}>
         <div className="m10">
            <div>{$t(L.ReloadLastSaveDesc)}</div>
            <div className="h5" />
            <div className="text-sm text-dimmed">{String(error)}</div>
            <div className="h10" />
            <button className="btn filled w100 p5" onClick={() => window.location.reload()}>
               {$t(L.ReloadLastSave)}
            </button>
         </div>
      </ModalComp>
   );
}
