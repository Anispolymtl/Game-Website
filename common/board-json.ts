import { TileJson } from './tile-json';

type BoardJson = {
    id: number,
    name: string,
    size: [number, number],
    board: TileJson[][]
}