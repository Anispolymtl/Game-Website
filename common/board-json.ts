import { TileJson } from './tile-json';

type BoardJson = {
    id: number,
    image: string,
    modifDate: Date,
    visibility: boolean,
    name: string,
    size: [number, number],
    board: TileJson[][]
}