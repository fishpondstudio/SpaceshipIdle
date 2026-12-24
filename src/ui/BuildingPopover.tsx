import { CloseButton, ScrollArea } from "@mantine/core";
import type React from "react";
import { useEffect } from "react";
import { GameStateUpdated, SetPopover } from "../game/Events";
import { BattleType } from "../game/logic/BattleType";
import { getBuildingName } from "../game/logic/BuildingLogic";
import { G } from "../utils/Global";
import { refreshOnTypedEvent } from "../utils/Hook";
import { $t, L } from "../utils/i18n";
import { AttackComp } from "./components/AttackComp";
import { DefenseComp } from "./components/DefenseComp";
import { StatusEffectComp } from "./components/StatusEffectComp";
import { TitleComp } from "./components/TitleComp";
import type { ITileWithGameState } from "./ITileWithGameState";

export function BuildingPopover({ tile, gs }: ITileWithGameState): React.ReactNode {
   const data = gs.tiles.get(tile);
   const handle = refreshOnTypedEvent(GameStateUpdated);

   // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
   useEffect(() => {
      if (G.runtime.battleType === BattleType.Peace || !gs.tiles.has(tile)) {
         SetPopover.emit(undefined);
      }
   }, [handle]);

   if (!data) {
      return null;
   }

   return (
      <>
         <div className="row mr5 ml10" style={{ height: "3.5rem" }}>
            <div>{getBuildingName(data.type)}</div>
            <div className="f1" />
            <CloseButton size="sm" onClick={() => SetPopover.emit(undefined)} />
         </div>
         <div className="divider" />
         <ScrollArea.Autosize scrollbars="y" style={{ height: "calc(100% - 3.5rem - 1px)" }}>
            <div className="h10" />
            <TitleComp>{$t(L.Level$1, data.level)}</TitleComp>
            <DefenseComp tile={tile} gs={gs} />
            <AttackComp tile={tile} gs={gs} />
            <StatusEffectComp tile={tile} gs={gs} />
            <div className="h10" />
         </ScrollArea.Autosize>
      </>
   );
}
