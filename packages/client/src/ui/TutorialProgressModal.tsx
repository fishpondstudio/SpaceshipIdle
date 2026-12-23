import { clearFlag, cls, formatNumber } from "@project/shared/src/utils/Helper";
import { GameStateUpdated, RequestHighlighter } from "../game/Events";
import { GameStateFlags } from "../game/GameState";
import { Tutorial } from "../game/Tutorial";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { ModalComp, useModal } from "../utils/ModalManager";
import { FloatingTip } from "./components/FloatingTip";
import { html } from "./components/RenderHTMLComp";

export function TutorialProgressModal(): React.ReactNode {
   const modal = useModal();
   let unfinished = false;
   return (
      <ModalComp size="lg" title={$t(L.TutorialProgress)}>
         <div className="m10">
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
               {Tutorial.map((step, i) => {
                  const [progress, total] = step.progress(G.save.state, G.runtime);
                  let active = false;
                  if (!unfinished && progress < total) {
                     unfinished = true;
                     active = true;
                  }
                  return (
                     <div
                        className="f1 row"
                        key={i}
                        onMouseEnter={() => {
                           RequestHighlighter.emit(step.elementId ? `#${step.elementId}` : null);
                        }}
                        onMouseLeave={() => {
                           RequestHighlighter.emit(null);
                        }}
                     >
                        {progress >= total && !unfinished ? (
                           <div className="mi fstart text-green">check_circle</div>
                        ) : (
                           <div className="mi fstart">circle</div>
                        )}
                        <div className="f1">
                           <FloatingTip label={() => html(step.desc())}>
                              <div className={cls(active ? "text-space" : null)}>{step.name()}</div>
                           </FloatingTip>
                           {active ? html(step.desc(), { className: "text-sm text-dimmed" }) : null}
                        </div>
                        {!unfinished || active ? (
                           <div className={cls(progress >= total ? "text-dimmed" : null)}>
                              {formatNumber(progress)}/{formatNumber(total)}
                           </div>
                        ) : null}
                     </div>
                  );
               })}
            </div>
            <div className="divider mx-10 my10"></div>
            <div className="row">
               <div className="f1"></div>
               <button
                  className="btn"
                  onClick={() => {
                     modal.close();
                     G.save.state.flags = clearFlag(G.save.state.flags, GameStateFlags.ShowTutorial);
                     GameStateUpdated.emit();
                  }}
               >
                  {$t(L.SkipTutorial)}
               </button>
            </div>
         </div>
      </ModalComp>
   );
}
