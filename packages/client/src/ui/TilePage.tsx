import type { Tile } from "@project/shared/src/utils/Helper";
import { useEffect } from "react";
import { GameStateUpdated } from "../game/Events";
import { BattleType } from "../game/logic/BattleType";
import { getShipBlueprint } from "../game/logic/ShipLogic";
import { G } from "../utils/Global";
import { refreshOnTypedEvent } from "../utils/Hook";
import { BatchOperationPage } from "./BatchOperationPage";
import { BuildingPage } from "./BuildingPage";
import { ConstructionPage } from "./ConstructionPage";
import { hideSidebar } from "./common/SidebarManager";
import { SidebarComp } from "./components/SidebarComp";

export function TilePage({ selectedTiles }: { selectedTiles: Set<Tile> }): React.ReactNode {
   refreshOnTypedEvent(GameStateUpdated);

   useEffect(() => {
      if (!G.runtime || G.runtime.battleType !== BattleType.Peace) {
         hideSidebar();
      }
   });

   const blueprint = getShipBlueprint(G.save.state);

   if (selectedTiles.size === 1) {
      for (const tile of selectedTiles) {
         const data = G.save.state.tiles.get(tile);
         if (data) {
            return <BuildingPage tile={tile} gs={G.save.state} readonly={false} />;
         }
         const enemy = G.runtime.right.tiles.get(tile);
         if (enemy) {
            return <BuildingPage tile={tile} gs={G.runtime.right} readonly={true} />;
         }
         if (blueprint.includes(tile)) {
            return <ConstructionPage tile={tile} gs={G.save.state} />;
         }
         return <HideSidebar key={tile} />;
      }
   }

   return <BatchOperationPage selectedTiles={selectedTiles} />;
}

function HideSidebar(): React.ReactNode {
   useEffect(hideSidebar, []);
   return <SidebarComp title={null} />;
}
