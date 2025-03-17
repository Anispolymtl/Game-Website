import { BoardTile, Coords, Player } from '@common/interfaces';

export interface PlayerCoords {
    init: Coords;
    current: Coords;
}

export interface PlayerData {
    player: Player;
    coords?: PlayerCoords;
}

export interface GameBoardTile extends BoardTile {
    playerId?: string;
}

export interface IsPlayerOrganizer {
    isOrganizer: boolean;
    roomId?: string;
}

export interface GameIds {
    player: string;
    room: string;
}
