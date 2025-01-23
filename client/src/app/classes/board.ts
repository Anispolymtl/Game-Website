import { TileType } from "@common/constants";
import { Tile } from "./tile";
import { BehaviorSubject, Observable } from "rxjs";

export class Board {
    name: string;
    private _size: [x: number, y: number];
    readonly VALID_SIZES = [[10, 10], [15, 15], [20, 20]];
    private _board: BehaviorSubject<Tile>[][];

    constructor(name: string, size: [x: number, y: number]) {
        this.name = name;
        this._size = [...size] as [number, number];
        this.initializeBoard(this._size);
    }

    initializeBoard(size: [x: number, y: number]) {
        const [x, y] = size;
        if (this.VALID_SIZES.some(([validX, validY]) => validX === x && validY === y))
            this._board = Array.from({ length: x }, () =>
                Array.from({ length: y }, () =>
                    new BehaviorSubject<Tile>(new Tile())));
        else
            console.log("Taille de plateau invalide");
    }

    updateTileType(coords: [x: number, y: number], type: TileType) {
        const [x, y] = coords;
        const tile: BehaviorSubject<Tile> = this._board[x][y];
        tile.value.type = type;
        this._board[x][y].next(tile.value);
    }

    getObservable(x: number, y: number): Observable<Tile> {
        return this._board[x][y].asObservable();
    }

    get board(): Tile[][] {
        return this._board.map(row => row.map(cell => cell.value));
    }

    get size(): [number, number] {
        return [...this._size];
    }

    get width(): number {
        return this.size[0];
    }

    get height(): number {
        return this.size[1];
    }
}
