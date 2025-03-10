import { BoardSizeKey } from '@common/constants';
import { BoardTile, Coords, Player, ValidMove } from '@common/interfaces';

export interface PlayerCoords {
    init: Coords,
    current: Coords,
}

export interface PlayerData {
    player: Player,
    coords?: PlayerCoords,
}

export interface GameBoardTile extends BoardTile {
    playerId?: string,
}

export interface IngameId {
    player: string,
    room: string,
}
