import { Coords } from "@app/interfaces/coords";
import { BoardSizeKey, gameMode, ItemType, TileType } from "./constants";

export interface GameSize {
    readonly size: readonly [number, number],
    readonly maxItems: number,
    readonly maxPlayers: number,
}

export interface GameInfo {
    id: number,
    name: string,
    gameMode: gameMode,
    imageLink: string,
    descriptionText: string,
    modifDate: Date,
    visibility: boolean,
    size: BoardSizeKey,
    board: BoardTile[][],
}


export interface BoardTile {
    type: TileType,
    item: ItemType,
}

export interface ValidityChecker {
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