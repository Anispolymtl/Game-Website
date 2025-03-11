import { BoardSizeKey, DOptions, GameMode, ItemType, TileType } from "./constants";

export interface GameSize {
    readonly size: readonly [number, number],
    readonly maxItems: number,
    readonly maxPlayers: number,
}

export interface GameInfo {
    _id?: string,
    name: string,
    description: string,
    gameMode: GameMode,
    modifDate: Date,
    visibility: boolean,
    size: BoardSizeKey,
    board: BoardTile[][],
}

export interface BoardTile {
    type: TileType,
    item: ItemType,
}

export interface Message {
    user: string,
    text: string,
    time: string,
}

export interface ValidityChecker {
    isNameTaken: boolean,
    nameLength: number,
    descriptionLength: number,
    invalidDoors: Coords[],
    terrainTileCount: number,
    totalTiles: number,
    totalItems: number,
    terrainTilePercentage: number,
    areAllTilesAccessible: boolean,
    isItemOnStructure: boolean,
    itemCount: Record<ItemType, number>,
}

export interface Log {
    title: string,
    errors: string[],
}

export interface Coords {
    x: number;
    y: number;
}

export interface GameInfoHttpResponse {
    id: string,
    logs: Log[],
    visibility: boolean;
}

export interface Player {
    name: string;
    avatar: number;
    score: number;
    isOrganizer: boolean;
    isVirtual: boolean;
    isReady: boolean;
    isPlaying: boolean;
    isWinner: boolean;
    attributes: PlayerAttributes;
}

export interface PlayerAttributes {
    attack: number;
    defense: number;
    speed: number;
    health: number;
    maxHealth: number;
    movement: number;
    action: number;
    d4: DOptions.ATTACK | DOptions.DEFENSE;
    d6: DOptions.ATTACK | DOptions.DEFENSE;
}

export interface AvatarMoves {
    avatar: number,
    moves: Coords[],
}

export interface ValidMove {
    coords: Coords,
    cost: number,
    previous?: Coords,
}

export interface GameStartResponse {
    board: BoardTile[][],
    avatarPos: [number, Coords][],
    boardSize: BoardSizeKey,
    gameMode: GameMode,
}
