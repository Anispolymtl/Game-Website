export const BOARD_VISUAL_HEIGHT = '45em';
export const BOARD_VISUAL_WIDTH = '45em';

export const Dimensions = {
    SMALL : [10, 10] as const,
    MEDIUM: [15, 15] as const,
    LARGE: [20, 20] as const,
};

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
}

export enum MouseButton {
    NONE = -1,
    LEFT = 0,
    RIGHT = 2,
}