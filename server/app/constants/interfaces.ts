import { BoardSizeKey } from "@common/constants";
import { BoardTile, Coords } from "@common/interfaces";

export interface PlayerCoords {
    init: Coords,
    current: Coords,
}

export interface RoomInfo {
    board: BoardTile[][],
    // players: Player[],
    boardSize: BoardSizeKey,
    validMoves?: Record<string, ValidMove>,
}

export interface ValidMove {
    coords: Coords,
    cost: number,
    previous?: Coords,
}
