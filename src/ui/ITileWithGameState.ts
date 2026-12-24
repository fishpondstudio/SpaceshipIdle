import type { GameState } from "../game/GameState";
import type { Tile } from "../utils/Helper";

export interface ITileWithGameState {
   tile: Tile;
   gs: GameState;
}
