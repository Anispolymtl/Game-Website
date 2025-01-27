import { ITEM_TYPE, TILE_TYPE } from "./constants"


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
    type: TILE_TYPE,
    item: ITEM_TYPE,
}