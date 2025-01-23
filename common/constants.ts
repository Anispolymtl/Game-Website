export enum TILE_TYPE {
    BASE = 0,
    WATER = 1,
    ICE = 2,
    WALL = 3,
    DOOR = 4,
}

export enum ITEM_TYPE {
    
}

export enum MOUSE_BUTTON {
    NONE = -1,
    LEFT = 0,
    RIGHT = 2,
}

export const Dimensions = {
    SMALL : [10, 10] as const,
    MEDIUM: [15, 15] as const,
    LARGE: [20, 20] as const,
};
