import { TileJson } from './tile-json';


export interface GameInfo {
    id: number,
    name: string,
    mode: string,
    image: string,
    descriptionText: string,
    showDescription: boolean,
    modifDate: Date,
    visibility: boolean,
    size: readonly [number, number],
    board: TileJson[][]
}