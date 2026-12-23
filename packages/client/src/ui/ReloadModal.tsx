import { $t, L } from "../utils/i18n";
import { showModal } from "../utils/ToggleModal";
import { hideLoading } from "./components/LoadingComp";
import { playError } from "./Sound";

/** For when the game in memory can no longer be trusted. Saving has to be stopped before */
export function showReloadModal(error: unknown): void {
   console.error(error);
   playError();
   hideLoading();
   showModal({
      title: $t(L.ReloadLastSave),
      children: <ReloadModal error={error} />,
      size: "sm",
   });
}

function ReloadModal({ error }: { error: unknown }): React.ReactNode {
   return (
      <div className="m10">
         <div>{$t(L.ReloadLastSaveDesc)}</div>
         <div className="h5" />
         <div className="text-sm text-dimmed">{String(error)}</div>
         <div className="h10" />
         <button className="btn filled w100 p5" onClick={() => window.location.reload()}>
            {$t(L.ReloadLastSave)}
         </button>
      </div>
   );
}
