import { BoardSizeKey } from "./constants";
import { DiceOption, GameLogEventType, GameMode, ItemType, TileType } from "./enums";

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
    avatar?: number;
    score: number;
    roomId?: string;
    isOrganizer: boolean;
    isVirtual: boolean;
    isReady: boolean;
    isPlaying: boolean;
    isWinner: boolean;
    isActive: boolean;
    isInventoryFull?: boolean;
    isInCombat?: boolean;
    hasFlag?: boolean;
    isAttacker?: boolean;
    attributes: PlayerAttributes;
    inventory: ItemType[];
    team?: 'WIZARDS' | 'WARRIORS';
    startPosition?: Coords;

}

export interface PlayerAttributes {
    attack: number;
    defense: number;
    speed: number;
    health: number;
    maxHealth: number;
    movement: number;
    action: number;
    evade: number;
    d4: DiceOption;
    d6: DiceOption;
    randomValue?: number;
}

export interface BasicAttributes {
    name: string;
    key: string;
    description: string;
}

export interface JoinRoomResponse {
    success: boolean;
    roomId: string;
    error: string;
}

export interface AvatarImage {
    index: number;
    link: string;
    visible: boolean;
    isTaken: boolean;
    ownerId: string;
}

export interface UpdateTileTypeResponse {
    coords: Coords,
    type: TileType,
}

export interface TurnData {
    moves?: Record<string, ValidMove>,
    actions?: Coords[],
}

export interface ValidMove {
    coords: Coords;
    cost: number;
    previous?: Coords;
}

export interface GameStartResponse {
    board: BoardTile[][],
    avatarPos: [number, Coords][],
    boardSize: BoardSizeKey,
    gameMode: GameMode,
    isDebug: boolean,
    playerList: Player[],
}

export interface AvatarMoves {
    avatar: number,
    moves: Coords[],
}

export interface AvatarWarp {
    avatar: number,
    coords: Coords,
}

export interface CombatResponse {
    attacker: Player,
    defender: Player,
}

export interface AttackResult {
    attackerRoll: number,
    defenderRoll: number,
}

export interface PlayerCoords {
    init: Coords;
    current: Coords;
}

export interface PlayerLeftResponse {
    avatar: number,
    playerCoords: PlayerCoords,
    name: string,
    hasItems?: boolean,
}

export interface ItemPickedUpResponse {
    type: ItemType,
    coords: Coords,
    rejected?: ItemType,
}

export interface GameLogEntry {
    content: string;
    author?: string;
    eventType: GameLogEventType;
    playersInvolved?: string[];
    timestamp?: string;
    actionDetail?: 'opened' | 'closed' | 'pickedUp' | 'dropped' | string;
    itemName?: string;
}

export interface TileUpdateData {
    type: number;
    coords: { x: number; y: number };
}

export interface EvadeData {
    player: string;
    success?: boolean;
}

export interface GameWinner {
    name?: string;
    team?: string;
}

export interface CombatDone {
    message?: string;
    winner?: string;
    evaded?: string;
}