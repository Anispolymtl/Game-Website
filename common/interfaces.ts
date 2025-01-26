import { TileJson } from './tile-json';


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