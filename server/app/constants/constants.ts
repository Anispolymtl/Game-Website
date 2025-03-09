import { TileType } from '@common/constants';

export const directions = {
    up: { x: 0, y: -1 },
    right: { x: 1, y: 0 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
};

export const TILE_COST: Record<TileType, number> = {
    [TileType.ICE]: 0,
    [TileType.BASE]: 1,
    [TileType.OPENED_DOOR]: 1,
    [TileType.WATER]: 2,
    [TileType.WALL]: Infinity,
    [TileType.DOOR]: Infinity,
};
