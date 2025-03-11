import { BoardSizeKey, DiceOption, GameMode, ItemType, TileType } from "./constants";

export interface GameSize {
    readonly size: readonly [number, number];
    readonly maxItems: number;
    readonly maxPlayers: number;
}

export interface GameInfo {
    _id?: string;
    name: string;
    description: string;
    gameMode: GameMode;
    modifDate: Date;
    visibility: boolean;
    size: BoardSizeKey;
    board: BoardTile[][];
}

export interface BoardTile {
    type: TileType;
    item: ItemType;
}

export interface Message {
    user: string;
    text: string;
    time: string;
}

export interface ValidityChecker {
    isNameTaken: boolean;
    nameLength: number;
    descriptionLength: number;
    invalidDoors: Coords[];
    terrainTileCount: number;
    totalTiles: number;
    totalItems: number;
    terrainTilePercentage: number;
    areAllTilesAccessible: boolean;
    isItemOnStructure: boolean;
    itemCount: Record<ItemType, number>;
}

export interface Log {
    title: string;
    errors: string[];
}

export interface Coords {
    x: number;
    y: number;
}

export interface GameInfoHttpResponse {
    id: string;
    logs: Log[];
    visibility: boolean;
}

export interface Player {
    id?: string;
    name: string;
    avatar: string;
    score: number;
    roomId?: string;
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
    d4: DiceOption;
    d6: DiceOption;
}

export interface JoinRoomResponse {
    success: boolean;
    roomId: string;
    error: string;
}

export interface validatePlayerResponse {
    success: boolean;
    newPlayerList: Player[];

}

export interface AvatarImage {
    index: number;
    link: string;
    visible: boolean;
    isTaken: boolean;
    ownerId: string;
}

export interface RoomInfo {
    board: BoardTile[][];
    players: Player[];
    boardSize: BoardSizeKey;
    validMoves?: Record<string, ValidMove>;
    isLocked: boolean;
}

export interface ValidMove {
    coords: Coords;
    cost: number;
    previous?: Coords;
}

export interface AvatarMoves {
    avatar: number,
    moves: Coords[],
}

export interface ToggleRoomLock {
    action: string,
    isLocked: boolean,
    error?: string,
}