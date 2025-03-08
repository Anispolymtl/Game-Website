import { ItemType, TileType, ValidBoardSizes } from '@common/constants';
import { BoardTile, Coords } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

export class Board {
    private _board: BehaviorSubject<BoardTile>[][] = [];
    private _size: [number, number];

    constructor(size: readonly [number, number]) {
        this._size = [...size] as [number, number];
        this.initializeBoard(this._size);
    }

    get board(): BoardTile[][] {
        return this._board.map((row) =>
            row.map((cell) => {
                const newCell: BoardTile = JSON.parse(JSON.stringify(cell.value));
                delete newCell.avatar;
                delete newCell.isHighlighted;
                return newCell;
            }),
        );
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

    loadBoard(board2Load: BoardTile[][]): ItemType[] {
        const items: ItemType[] = [];
        if (board2Load && board2Load.length > 0 && board2Load[0].length > 0) {
            if (this._size[0] === board2Load[0].length && this._size[1] === board2Load.length) {
                board2Load.forEach((row, y) => {
                    row.forEach((cell, x) => {
                        this._board[y][x].next({
                            type: cell.type,
                            item: cell.item,
                            avatar: cell.avatar,
                            isHighlighted: cell.isHighlighted,
                        } as BoardTile);
                        if (cell.item !== ItemType.NONE) {
                            items.push(cell.item);
                        }
                    });
                });
            }
        }
        return items;
    }

    getTileType(coords: Coords): TileType {
        return this._board[coords.y][coords.x].value.type;
    }

    getTileItem(coords: Coords): ItemType {
        return this._board[coords.y][coords.x].value.item;
    }

    getTileAvatar(coords: Coords): number | undefined {
        return this._board[coords.y][coords.x].value.avatar;
    }

    getTileIsHighlighted(coords: Coords): boolean | undefined {
        return this._board[coords.y][coords.x].value.isHighlighted;
    }

    updateTileType(coords: Coords, type: TileType): void {
        const tile: BehaviorSubject<BoardTile> = this._board[coords.y][coords.x];
        tile.next({ ...tile.value, type });
    }

    updateTileItem(coords: Coords, item: ItemType): void {
        const tile: BehaviorSubject<BoardTile> = this._board[coords.y][coords.x];
        tile.next({ ...tile.value, item });
    }

    updateTileAvatar(coords: Coords, avatar: number): void {
        const tile: BehaviorSubject<BoardTile> = this._board[coords.y][coords.x];
        tile.next({ ...tile.value, avatar });
    }

    updateTileIsHighlighted(coords: Coords, isHighlighted: boolean): void {
        const tile: BehaviorSubject<BoardTile> = this._board[coords.y][coords.x];
        tile.next({ ...tile.value, isHighlighted });
    }

    removeTileAvatar(coords: Coords): void {
        const tile: BehaviorSubject<BoardTile> = this._board[coords.y][coords.x];
        delete tile.value.avatar;
        tile.next(tile.value);
    }

    getObservable(coords: Coords): Observable<BoardTile> {
        return this._board[coords.y][coords.x].asObservable();
    }

    private initializeBoard(size: readonly [x: number, y: number]): void {
        const [x, y] = size;
        if (Object.values(ValidBoardSizes).some(([validX, validY]) => validX === x && validY === y)) {
            this._board = Array.from({ length: x }, () =>
                Array.from({ length: y }, () => {
                    return new BehaviorSubject<BoardTile>({ type: TileType.BASE, item: ItemType.NONE } as BoardTile);
                }),
            );
        } else {
            throw new Error('Invalid board size');
        }
    }
}
