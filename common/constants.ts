import { BoardTile, GameInfo, GameSize } from "./interfaces";

export const BOARD_VISUAL_HEIGHT = '45em';
export const BOARD_VISUAL_WIDTH = '45em';
export const MIN_NAME_CHAR_LENGTH = 3;
export const MAX_NAME_CHAR_LENGTH = 200;

export const ITEM_TILE_HEIGHT = '3em';
export const ITEM_TILE_WIDTH = '3em';

export const MAX_DESCRIPTION_CHARACTERS = 300;
export const MIN_DESCRIPTION_CHARACTERS = 10;

export const MAX_NAME_CHARACTERS = 30;
export const MIN_NAME_CHARACTERS = 4;

export const API_URL = 'http://localhost:3000/api/boards';
export const API_IMAGE_URL = 'http://localhost:3000/api/images';

export enum ClickType {
    UP = 0,
    DOWN = 1,
    SWIPE = 2,
    DRAG = 3,
    DROP = 4,
    DRAGEND = 5,
}

export enum GameMode {
    NORMAL = 'Classique',
    CTF = 'Capture The Flag',
}

export enum TileType {
    BASE = 0,
    WATER = 1,
    ICE = 2,
    OPENED_DOOR = 3,
    WALL = 4,
    DOOR = 5,
}

export enum ItemType {
    NONE = 0,
    ATTR1 = 1,
    ATTR2 = 2,
    COND1 = 3,
    COND2 = 4,
    FONC1 = 5,
    FONC2 = 6,
    RAND = 7,
    START = 8,
    FLAG = 9,
}

// Might not be needed
export const GAMEPLAY_ITEMS = [
    ItemType.ATTR1,
    ItemType.ATTR2,
    ItemType.COND1,
    ItemType.COND2,
    ItemType.FONC1,
    ItemType.FONC2,
    ItemType.RAND,
];

export const BoardConfig = {
    MIN_NAME_CHAR_LENGTH: 3,
    MAX_NAME_CHAR_LENGTH: 200,
    MIN_DESCRIPTION_CHARACTERS: 3,
    MAX_DESCRIPTION_CHARACTERS: 700,
    MAX_WIDTH: 50,
    MAX_HEIGHT: 50
};


export const TERRAIN_TILES = [
    TileType.BASE,
    TileType.WATER,
    TileType.ICE,
];

export const DOOR_TILES = [
    TileType.DOOR,
    TileType.OPENED_DOOR,
];

export enum MouseButton {
    NONE = -1,
    LEFT = 0,
    RIGHT = 2,
}

export const ValidBoardSizes = {
    SMALL: [10, 10],
    MEDIUM: [15, 15],
    LARGE: [20, 20],
} as const;
// Ask if its okay to make a type from the keys
export type BoardSizeKey = keyof typeof ValidBoardSizes;

export const GameSizeConfig: Record<BoardSizeKey, GameSize> = {
    SMALL: { size: [10, 10], maxItems: 2, maxPlayers: 2 },
    MEDIUM: { size: [15, 15], maxItems: 4, maxPlayers: 4 },
    LARGE: { size: [20, 20], maxItems: 6, maxPlayers: 6 },
} as const;

export function isBoardEmpty(board: BoardTile[][]) {
    return board.length === 1 && board[0].length === 0;
}

export function getGenericGameinfo(sizeKey: BoardSizeKey, gamemode: GameMode): GameInfo {
    return {
        name: '-1',
        gamemode,
        imageLink: '',
        descriptionText: '',
        modifDate: new Date(),
        visibility: false,
        size: sizeKey,
        board: [[]],
    }
}

export function getInitializedItemRecord<T>(initializeFunc: () => T) {
    const newRecord = {} as Record<ItemType, T>;

    for (const itemType of Object.values(ItemType)) {
        if (typeof itemType === 'number') {
            newRecord[itemType] = initializeFunc();
        }
    }

    return newRecord;
}

export function cloneGameInfo(gameInfo: GameInfo) {
    const newGameInfo = { ...gameInfo };

    newGameInfo.board = gameInfo.board.map(row =>
        row.map(tile => ({ ...tile }))
    );

    return newGameInfo;
}