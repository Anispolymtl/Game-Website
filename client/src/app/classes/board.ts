import { Coords } from '@app/interfaces/coords';
import { isBoardEmpty, ItemType, TileType, ValidBoardSizes } from '@common/constants';
import { BoardTile } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

export class Board {
    name: string;

    private _size: [x: number, y: number];
    private _board: BehaviorSubject<BoardTile>[][];

    constructor(size: readonly [x: number, y: number]) {
        this._size = [...size] as [number, number];
        this.initializeBoard(this._size);
    }

    get board(): BoardTile[][] {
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

    loadBoard(board2Load: BoardTile[][]): [Coords, ItemType][] {
        if (isBoardEmpty(board2Load)) return [];

        const itemsCoords: [Coords, ItemType][] = [];
        if (this._size[0] === board2Load[1].length && this._size[0] === board2Load.length)
            board2Load.forEach((row, y) => {
                row.forEach((cell, x) => {
                    this._board[y][x].next({ type: cell.type, item: ItemType.NONE });
                    if (cell.item !== ItemType.NONE) itemsCoords.push([{ x, y }, cell.item]);
                });
            });

        return itemsCoords;
    }

    initializeBoard(size: readonly [x: number, y: number]) {
        const [x, y] = size;
        if (Object.values(ValidBoardSizes).some(([validX, validY]) => validX === x && validY === y)) {
            this._board = Array.from({ length: x }, () =>
                Array.from({ length: y }, () => {
                    return new BehaviorSubject<BoardTile>({ type: TileType.BASE, item: ItemType.NONE });
                }),
            );
        }

        // CHANGE ALERT
        else alert('Taille de plateau invalide');
    }

    // Ask about these two functions if they are too similar and counts as code dupe
    updateTileType(coords: Coords, type: TileType) {
        const tile: BehaviorSubject<BoardTile> = this._board[coords.y][coords.x];
        tile.value.type = type;
        this._board[coords.y][coords.x].next(tile.value);
    }

    updateTileItem(coords: Coords, item: ItemType) {
        const tile: BehaviorSubject<BoardTile> = this._board[coords.y][coords.x];
        tile.value.item = item;
        this._board[coords.y][coords.x].next(tile.value);
    }

    getObservable(coords: Coords): Observable<BoardTile> {
        return this._board[coords.y][coords.x].asObservable();
    }

    getTileType(coords: Coords): TileType {
        return this._board[coords.y][coords.x].value.type;
    }

    getTileItem(coords: Coords): ItemType {
        return this._board[coords.y][coords.x].value.item;
    }
}
