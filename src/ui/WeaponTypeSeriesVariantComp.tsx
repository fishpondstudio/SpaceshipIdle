import type React from "react";
import { Config } from "../game/Config";
import type { Building } from "../game/definitions/Buildings";
import { BuildingTypeLabel } from "../game/definitions/BuildingType";
import { parseBuildingCode } from "../game/logic/BuildingLogic";
import { $t, L } from "../utils/i18n";

export function WeaponTypeSeriesVariantComp({ building }: { building: Building }): React.ReactNode {
   const def = Config.Buildings[building];
   const codeLabel = BuildingTypeLabel[def.type]();
   const { type, series, variant } = parseBuildingCode(building);
   return (
      <>
         <div className="row">
            <div className="f1">{$t(L.Type)}</div>
            <div>
               {def.type} ({codeLabel})
            </div>
         </div>
         <div className="row">
            <div className="f1">{$t(L.Series)}</div>
            <div>{series}</div>
         </div>
         <div className="row">
            <div className="f1">{$t(L.Variant)}</div>
            <div>{variant ?? $t(L.BaseVariant)}</div>
         </div>
      </>
   );
}
