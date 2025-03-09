import { BoardTile } from '@common/interfaces';
import { BoardSizeKey, ItemType, TileType } from '@common/constants';
import { Coords, Player, ValidMove } from '@common/interfaces';

export interface PlayerCoords {
    init: Coords,
    current: Coords,
}

export interface PlayerData {
    player: Player,
    coords?: PlayerCoords,
}

export interface RoomInfo {
    board: GameBoardTile[][],
    players: Record<string, PlayerData>,
    maxPlayers: number,
    boardSize: BoardSizeKey,
    validMoves?: Record<string, ValidMove>,
}

export interface GameBoardTile extends BoardTile {
    playerId?: string,
}
