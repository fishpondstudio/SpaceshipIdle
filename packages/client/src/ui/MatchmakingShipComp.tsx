import { formatNumber, mMapOf, mReduceOf } from "@project/shared/src/utils/Helper";
import type React from "react";
import { Config } from "../game/Config";
import type { GameState } from "../game/GameState";
import { getElementDesc, getUsedQuantum } from "../game/logic/QuantumElementLogic";
import { calcSpaceshipXP } from "../game/logic/ResourceLogic";
import { getTechName } from "../game/logic/TechLogic";
import { $t, L } from "../utils/i18n";
import { FloatingTip } from "./components/FloatingTip";

export function MatchmakingShipComp({ ship }: { ship: GameState }): React.ReactNode {
   return (
      <>
         <div className="row text-space">
            <div>{$t(L.SpaceshipPrefix$1, ship.name)}</div>
            <div className="f1" />
         </div>
         <div className="row">
            <div className="f1">{$t(L.Quantum)}</div>
            <div>{formatNumber(getUsedQuantum(ship))}</div>
         </div>
         <div className="row">
            <div className="f1">{$t(L.SpaceshipXP)}</div>
            <div>{formatNumber(calcSpaceshipXP(ship))}</div>
         </div>
         <div className="row">
            <div className="f1">{$t(L.Modules)}</div>
            <div>{mReduceOf(ship.tiles, (prev, tile, data) => prev + 1, 0)}</div>
         </div>
         <div className="row g5">
            <div className="f1">{$t(L.Research)}</div>
            <div>{ship.unlockedTech.size}</div>
            <FloatingTip
               label={() =>
                  Array.from(ship.unlockedTech)
                     .map((tech) => getTechName(tech))
                     .join(", ")
               }
            >
               <div className="mi sm text-space">info</div>
            </FloatingTip>
         </div>
         <div className="divider mx-10 my5 dashed" />
         <div className="f1">{$t(L.ElementThisRun)}</div>
         <div className="text-sm">
            {mMapOf(ship.elements, (element, data) => {
               const effect = Config.Elements.get(element);
               if (!effect) {
                  return null;
               }
               return (
                  <div className="row" key={element}>
                     <div>
                        {element} <span className="text-dimmed">({getElementDesc(element, 1)})</span>
                     </div>
                     {typeof effect === "string" ? (
                        <div className="f1 text-right nowrap">
                           {data.hp} + {data.damage} ({data.amount})
                        </div>
                     ) : (
                        <div className="f1 text-right">{data.amount}</div>
                     )}
                  </div>
               );
            })}
         </div>
      </>
   );
}
