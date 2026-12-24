import { TextInput } from "@mantine/core";
import { GameStateUpdated } from "../game/Events";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { html } from "./components/RenderHTMLComp";

export function TutorialBasicConceptModal(): React.ReactNode {
   const modal = useModal();
   return (
      <ModalComp size="lg" title={$t(L.TutorialIntroduction)}>
         <div className="m10">
            <div>{html($t(L.TutorialIntro), { className: "render-html" })}</div>
            <div className="h10" />
            {html($t(L.TutorialGameControlContent), { className: "render-html" })}
            <div className="h5" />
            <div className="text-dimmed panel p5 text-sm row g5 bg-dark">
               <div className="mi lg fstart">mouse</div>
               {html($t(L.TutorialAdvancedGameControlContent), { className: "render-html" })}
            </div>
            <div className="divider my10 mx-10" />
            <div className="text-dimmed mb5">{$t(L.SpaceshipName)}</div>
            <TextInput
               className="f1"
               value={G.save.state.name}
               onChange={(e) => {
                  G.save.state.name = e.target.value;
                  GameStateUpdated.emit();
               }}
            />
            <div className="h10" />
            <button className="btn filled text-lg w100 py5 row" onClick={modal.close}>
               {$t(L.StartPlaying)}
            </button>
         </div>
      </ModalComp>
   );
}
