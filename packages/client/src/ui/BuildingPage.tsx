import type React from "react";
import { Config } from "../game/Config";
import { BuildingTypeLabel } from "../game/definitions/BuildingType";
import { GameOptionUpdated } from "../game/Events";
import { getBuildingName } from "../game/logic/BuildingLogic";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { AttackComp } from "./components/AttackComp";
import { DefenseComp } from "./components/DefenseComp";
import { FloatingTip } from "./components/FloatingTip";
import { SidebarComp } from "./components/SidebarComp";
import { StatusEffectComp } from "./components/StatusEffectComp";
import { TextureComp } from "./components/TextureComp";
import { TitleComp } from "./components/TitleComp";
import { UpgradeComp } from "./components/UpgradeComp";
import { VideoTutorialComp } from "./components/VideoTutorialComp";
import type { ITileWithGameState } from "./ITileWithGameState";
import { WeaponTypeSeriesVariantComp } from "./WeaponTypeSeriesVariantComp";

export function BuildingPage({ tile, gs, readonly }: ITileWithGameState & { readonly: boolean }): React.ReactNode {
   refreshOnTypedEvent(GameOptionUpdated);
   const data = gs.tiles.get(tile);
   if (!data) {
      return null;
   }
   const def = Config.Buildings[data?.type];
   const codeLabel = BuildingTypeLabel[def.type]();
   return (
      <SidebarComp
         title={
            <FloatingTip
               w={300}
               label={() => <WeaponTypeSeriesVariantComp building={data.type} />}
               disabled={codeLabel.length <= 0}
               position="left"
            >
               <div className="row g5">
                  <TextureComp name={`Building/${data.type}`} style={{ margin: "-1rem -0.5rem" }} />
                  <div className="f1">{getBuildingName(data.type)}</div>
               </div>
            </FloatingTip>
         }
      >
         <div className="h10" />
         {readonly ? (
            <TitleComp>{$t(L.Level$1, data.level)}</TitleComp>
         ) : (
            <>
               <UpgradeComp tile={tile} gs={gs} />
               <VideoTutorialComp tutorial="Move" className="mx10 mt10" />
               <VideoTutorialComp tutorial="Recycle" className="mx10 mt10" />
            </>
         )}
         <DefenseComp tile={tile} gs={gs} />
         <AttackComp tile={tile} gs={gs} />
         <StatusEffectComp tile={tile} gs={gs} />
         <div className="h10" />
      </SidebarComp>
   );
}
