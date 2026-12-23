import { type Planet, PlanetType } from "../game/definitions/Galaxy";
import { $t, L } from "../utils/i18n";
import { GalaxyFriendshipComp } from "./components/GalaxyFriendshipComp";
import { GalaxyWarComp } from "./components/GalaxyWarComp";
import { html } from "./components/RenderHTMLComp";
import { SidebarComp } from "./components/SidebarComp";
import { TextureComp } from "./components/TextureComp";
import { GalaxySpyComp } from "./GalaxySpyComp";

export function PlanetPage({ planet }: { planet: Planet }): React.ReactNode {
   return (
      <SidebarComp
         title={
            <div className="row">
               <TextureComp name={`Galaxy/${planet.texture}`} />
               <div className="f1">{planet.name}</div>
            </div>
         }
      >
         <div className="m10 text-sm">
            {planet.type === PlanetType.State
               ? html($t(L.NeutralStateDescHTML$1, planet.name), { className: "render-html" })
               : html($t(L.PirateDescHTML$1, planet.name), { className: "render-html" })}
         </div>
         <div className="divider my10" />
         <div className="title g5">
            <div className="mi sm">visibility</div>
            <div>{$t(L.GatherIntelligence)}</div>
         </div>
         <div className="divider my10" />
         <div className="mx10">
            <GalaxySpyComp planet={planet} />
         </div>
         {planet.type === PlanetType.State ? (
            <>
               <div className="divider my10" />
               <div className="title g5">
                  <div className="mi sm">handshake</div>
                  <div>{$t(L.DeclareFriendship)}</div>
               </div>
               <div className="divider my10" />
               <div className="mx10">
                  <GalaxyFriendshipComp planet={planet} />
               </div>
            </>
         ) : null}
         {planet.type !== PlanetType.Me ? (
            <>
               <div className="divider my10" />
               <div className="title g5">
                  <div className="mi sm">swords</div>
                  <div>{$t(L.DeclareWar)}</div>
               </div>
               <div className="divider my10" />
               <div className="mx10">
                  <GalaxyWarComp planet={planet} />
               </div>
            </>
         ) : null}
         <div className="h10" />
      </SidebarComp>
   );
}
