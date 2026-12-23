import { useEffect, useState } from "react";
import { OnLanguageChanged } from "../game/Events";
import { type Backup, exportRawSave, loadBackups, resetGame, restoreBackup } from "../game/LoadSave";
import { type SaveError, SaveProblemLabel } from "../game/SaveFormat";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { ModalComp } from "../utils/ModalManager";
import { ChangeLanguageComp } from "./ChangeLanguageComp";
import { showPanel } from "./common/ShowPanel";
import { replaceSaveAndReload } from "./ReplaceSave";

/** Shown instead of the game, so `G.save` and `G.runtime` do not exist */
export function showLoadErrorModal(error: SaveError, raw?: Uint8Array): void {
   showPanel(LoadErrorModal, { error, raw });
}

function LoadErrorModal({ error, raw }: { error: SaveError; raw?: Uint8Array }): React.ReactNode {
   refreshOnTypedEvent(OnLanguageChanged);
   const [backups, setBackups] = useState<Backup[]>([]);
   const [confirmStartOver, setConfirmStartOver] = useState(false);
   useEffect(() => {
      loadBackups().then(setBackups);
   }, []);
   return (
      <ModalComp size="sm" title={$t(L.SaveFileCannotBeLoaded)}>
         <div className="m10">
            <ChangeLanguageComp />
            <div className="h10" />
            <div>{SaveProblemLabel[error.problem]()}</div>
            <div className="text-sm text-dimmed">{error.detail}</div>
            <div className="h10" />
            <div>{$t(L.SaveFileNotChanged)}</div>
            <div className="h10" />
            <button className="btn filled w100 p5" onClick={() => window.location.reload()}>
               {$t(L.TryAgain)}
            </button>
            {raw?.length ? (
               <>
                  <div className="h5" />
                  <button className="btn w100 p5" onClick={() => exportRawSave(raw)}>
                     {$t(L.ExportSaveFile)}
                  </button>
               </>
            ) : null}
            <div className="h5" />
            <button
               className="btn red w100 p5"
               onClick={() => {
                  if (confirmStartOver) {
                     replaceSaveAndReload(resetGame);
                  } else {
                     setConfirmStartOver(true);
                  }
               }}
            >
               {confirmStartOver ? $t(L.StartOverConfirm) : $t(L.StartOver)}
            </button>
            {backups.length > 0 ? (
               <>
                  <div className="divider my10 mx-10" />
                  <div className="text-sm text-dimmed">{$t(L.RestoreBackupDesc)}</div>
                  {backups.map((backup) => (
                     <div className="row mt5" key={backup.name}>
                        <div className="f1">{new Date(backup.time).toLocaleString()}</div>
                        <button
                           className="btn text-sm"
                           onClick={() => replaceSaveAndReload(() => restoreBackup(backup))}
                        >
                           {$t(L.RestoreBackup)}
                        </button>
                     </div>
                  ))}
               </>
            ) : null}
         </div>
      </ModalComp>
   );
}
