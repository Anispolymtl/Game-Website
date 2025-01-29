export const BOARD_VISUAL_HEIGHT = '45em';
export const BOARD_VISUAL_WIDTH = '45em';

export const ValidBoardSizes = {
    SMALL: [10, 10],
    MEDIUM: [15, 15],
    LARGE: [20, 20],
} as const;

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

export enum MouseButton {
    NONE = -1,
    LEFT = 0,
    RIGHT = 2,
}
