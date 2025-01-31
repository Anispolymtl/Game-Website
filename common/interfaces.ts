import { Gamemode, ItemType, TileType } from "./constants";

export interface GameSize {
    readonly size: readonly [number, number],
    readonly maxItems: number,
    readonly maxPlayers: number,
}

export interface GameInfo {
    id: number,
    name: string,
    mode: Gamemode,
    imageLink: string,
    descriptionText: string,
    modifDate: Date,
    visibility: boolean,
    size: readonly [number, number],
    board: BoardTile[][] | null,
}


export interface BoardTile {
    type: TileType,
    item: ItemType,
}