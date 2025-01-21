import { BehaviorSubject, Observable } from "rxjs";
import { TILE_TYPE } from "src/constants";

export class Board {
    name: string;
    private _size: [x: number, y: number];
    readonly VALID_SIZES = [[10, 10], [15, 15], [20, 20]];
    private _board: BehaviorSubject<TILE_TYPE>[][];

    constructor(name: string, size: [x: number, y: number]) {
        this.name = name;
        this._size = [...size] as [number, number];
        this.initializeBoard(this.size);
    }

    initializeBoard(size: [x: number, y: number]) {
        let [x, y] = size;
        if (this.VALID_SIZES.some(([validX, validY]) => validX === x && validY === y))
            this._board = Array.from({ length: x }, () =>
                Array.from({ length: y }, () =>
                    new BehaviorSubject<TILE_TYPE>(TILE_TYPE.BASE)));
        else
            console.log("Taille de plateau invalide");
    }

    updateBoard(coords: [x: number, y: number], type: TILE_TYPE) {
        let [x, y] = coords;
        this._board[x][y].next(type);
    }

    getObservable(x: number, y: number): Observable<TILE_TYPE> {
        return this._board[x][y].asObservable();
    }

    get board(): TILE_TYPE[][] {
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
