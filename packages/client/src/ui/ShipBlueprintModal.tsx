import { Select } from "@mantine/core";
import { cls, iMapOf, randOne, type Tile, tileToPoint } from "@project/shared/src/utils/Helper";
import { useState } from "react";
import { type Blueprint, Blueprints } from "../game/definitions/Blueprints";
import { ShipClass, ShipClassList } from "../game/definitions/ShipClass";
import { GameStateUpdated } from "../game/Events";
import { calculateAABB, getFullShipBlueprint } from "../game/logic/ShipLogic";
import { getBuildingsWithinShipClass } from "../game/logic/TechLogic";
import { G } from "../utils/Global";
import { $t, L } from "../utils/i18n";
import { ModalComp } from "../utils/ModalManager";
import { pxToRem } from "./common/UIScaling";
import { html } from "./components/RenderHTMLComp";
import { TextureComp } from "./components/TextureComp";

export function ShipBlueprintModal() {
   const [shipClass, setShipClass] = useState<ShipClass>(ShipClassList[0]);
   const [blueprint, setBlueprint] = useState<Blueprint>(G.save.state.blueprint);
   const desc = Blueprints[blueprint].desc;
   return (
      <ModalComp size="lg" title={$t(L.ShipBlueprint)}>
         <>
            {import.meta.env.DEV && (
               <button
                  className="btn mx10 mt10"
                  onClick={() => {
                     G.save.state.tiles.clear();
                     G.save.state.blueprint = blueprint;
                     const buildings = getBuildingsWithinShipClass(shipClass);
                     Blueprints[blueprint].blueprint[shipClass].forEach((tile) => {
                        G.save.state.tiles.set(tile, { type: randOne(buildings), level: 1 });
                        G.runtime.expire(tile);
                     });
                     GameStateUpdated.emit();
                  }}
               >
                  Load
               </button>
            )}
            <Select
               className="m10"
               checkIconPosition="right"
               allowDeselect={false}
               data={Object.entries(Blueprints).map(([key, def]) => ({
                  label: $t(L.SpaceshipPrefix$1, def.name()),
                  value: key,
               }))}
               value={blueprint}
               onChange={(value) => setBlueprint(value as Blueprint)}
            />
            {desc ? (
               <div className="panel m10 py5">
                  <div className="h5" />
                  <div className="title my5">{$t(L.UniqueBonus)}</div>
                  <div className="h5" />
                  {html(desc(), { className: "render-html" })}
               </div>
            ) : null}
            <div className="divider" />
            <div className="row g0">
               <div className="f1 stretch ship-blueprint-tabs">
                  {ShipClassList.map((shipClass_) => (
                     <div
                        className={cls(shipClass_ === shipClass ? "active" : null)}
                        key={shipClass_}
                        onClick={() => {
                           setShipClass(shipClass_);
                        }}
                     >
                        {ShipClass[shipClass_].name()}
                     </div>
                  ))}
               </div>
               <div className="divider vertical"></div>
               <div className="m20">
                  <ShipBlueprintComp
                     layout={getFullShipBlueprint(Blueprints[blueprint].blueprint)}
                     highlight={new Set(Blueprints[blueprint].blueprint[shipClass])}
                     width={400}
                  />
               </div>
            </div>
         </>
      </ModalComp>
   );
}

const MarginPercent = 0.15;

export function ShipBlueprintComp({
   layout,
   width,
   height,
   highlight,
}: {
   layout: Iterable<Tile>;
   highlight: Set<Tile>;
   width?: number;
   height?: number;
}): React.ReactNode {
   const aabb = calculateAABB(layout);
   if (width && height) {
      throw new Error("width and height cannot be set at the same time");
   }
   let tileSize: number;
   if (width) {
      tileSize = width / (aabb.width + 1);
      height = (width * (aabb.height + 1)) / (aabb.width + 1);
   }
   if (height) {
      tileSize = height / (aabb.height + 1);
      width = (height * (aabb.width + 1)) / (aabb.height + 1);
   }
   if (highlight.size === 0) {
      return (
         <div
            className="col g5 text-dimmed"
            style={{ width: width && pxToRem(width), height: height && pxToRem(height) }}
         >
            <TextureComp name="Others/Drill" width={24 * 3} />
            <div>{$t(L.UnderDevelopment)}</div>
            <div className="h20" />
         </div>
      );
   }
   const min = aabb.min;
   return (
      <div className="ship-blueprint" style={{ width: width && pxToRem(width), height: height && pxToRem(height) }}>
         {iMapOf(layout, (tile) => {
            const { x, y } = tileToPoint(tile);
            return (
               <div
                  key={tile}
                  style={{
                     left: pxToRem((x - min.x) * tileSize),
                     top: pxToRem((y - min.y) * tileSize),
                     margin: pxToRem((tileSize * MarginPercent) / 2),
                     width: pxToRem(tileSize * (1 - MarginPercent)),
                     height: pxToRem(tileSize * (1 - MarginPercent)),
                     opacity: highlight.has(tile) ? 0.75 : 0.25,
                  }}
               ></div>
            );
         })}
      </div>
   );
}
