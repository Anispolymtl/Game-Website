import { ItemType, TileType } from "./constants"

export interface GameSize {
    readonly size: readonly [number, number],
    readonly maxItems: number,
    readonly maxPlayers: number,
}

export interface GameInfo {
    id: number,
    name: string,
    mode: string,
    imageLink: string,
    descriptionText: string,
    modifDate: Date,
    visibility: boolean,
    size: readonly [number, number],
    board: TileJson[][]
}


export interface TileJson {
    type: ItemType,
    item: TileType,
}