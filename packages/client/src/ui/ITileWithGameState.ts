import type { Tile } from "@project/shared/src/utils/Helper";
import type { GameState } from "../game/GameState";

export interface ITileWithGameState {
   tile: Tile;
   gs: GameState;
}
