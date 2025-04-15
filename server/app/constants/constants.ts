import { TileType } from '@common/enums';

export const TIMER_REFRESH_MS = 1000;
export const PLAYER_JOIN_WAIT_MS = 10000;

export const ROUND_TIMER_SEC = 30;
export const ROUND_CHANGE_TIMER_SEC = 3;

export const ITEM_BONUS_ONE = 1;
export const ITEM_BONUS_TWO = 2;

export const EVADE_CHANCE = 0.3;
export const ICE_DEBUFF = -2;

export const EVADE_COMBAT_TURN_TIME_SEC = 5;
export const NON_EVADE_COMBAT_TURN_TIME_SEC = 3;
export const COMBAT_TURN_INTERMISSION_SEC = 2;

export const DELAY_BEFORE_EMITTING_TIME = 1000;
export const PRIVATE_ROOM_ID = 'serverRoom';
export const MAX_MESSAGE_LENGTH = 200;

export const MAX_MESSAGES = 100;


export const DIRECTIONS = {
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
