import logo from "../assets/images/logo.png";
import { OnLanguageChanged } from "../game/Events";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { ChangeLanguageComp } from "./ChangeLanguageComp";
import { showPanel } from "./common/ShowPanel";
import { html } from "./components/RenderHTMLComp";
import { TutorialBasicConceptModal } from "./TutorialBasicConceptModal";

export function NewPlayerModal(): React.ReactNode {
   refreshOnTypedEvent(OnLanguageChanged);
   const modal = useModal();
   return (
      <ModalComp size="lg" title={$t(L.WelcomeToSpaceshipIdle)}>
         <div className="m10">
            <img src={logo} className="w100 br5" />
            {html($t(L.WelcomeToSpaceshipIdle2ndPlaytest))}
            <div className="h10" />
            <ChangeLanguageComp />
            <div className="h10" />
            <button
               className="btn filled text-lg w100 py5 row"
               onClick={() => showPanel(TutorialBasicConceptModal, {}, { replace: modal.id })}
            >
               {$t(L.Next)}
            </button>
         </div>
      </ModalComp>
   );
}
