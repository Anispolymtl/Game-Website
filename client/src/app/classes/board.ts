import { Coords } from '@app/interfaces/coords';
import { ItemType, TileType, ValidBoardSizes } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';
import { Tile } from './tile';

export class Board {
    name: string;

    private _size: [x: number, y: number];
    private _board: BehaviorSubject<Tile>[][];

    constructor(name: string, size: readonly [x: number, y: number]) {
        this.name = name;
        this._size = [...size] as [number, number];
        this.initializeBoard(this._size);
    }

    get board(): Tile[][] {
        return this._board.map((row) => row.map((cell) => cell.value));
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

    initializeBoard(size: readonly [x: number, y: number]) {
        const [x, y] = size;
        if (Object.values(ValidBoardSizes).some(([validX, validY]) => validX === x && validY === y))
            this._board = Array.from({ length: x }, () => Array.from({ length: y }, () => new BehaviorSubject<Tile>(new Tile())));
        else alert('Taille de plateau invalide');
    }

    // Ask about these two functions if they are too similar and counts as code dupe
    updateTileType(coords: Coords, type: TileType) {
        const tile: BehaviorSubject<Tile> = this._board[coords.x][coords.y];
        tile.value.type = type;
        this._board[coords.x][coords.y].next(tile.value);
    }

    updateTileItem(coords: Coords, item: ItemType) {
        const tile: BehaviorSubject<Tile> = this._board[coords.x][coords.y];
        tile.value.item = item;
        this._board[coords.x][coords.y].next(tile.value);
    }

    getObservable(coords: Coords): Observable<Tile> {
        return this._board[coords.x][coords.y].asObservable();
    }

    getTileType(coords: Coords): TileType {
        return this._board[coords.x][coords.y].value.type;
    }

    getTileItem(coords: Coords): ItemType {
        return this._board[coords.x][coords.y].value.item;
    }
}
