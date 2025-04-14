import { VisualBoardTile } from '@app/interfaces/interfaces';
import { ValidBoardSizes } from '@common/constants';
import { ItemType, TileType } from '@common/enums';
import { BoardTile, Coords } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

export class Board {
    private _board: BehaviorSubject<VisualBoardTile>[][] = [];
    private _size: [number, number];

    constructor(size: readonly [number, number]) {
        this._size = [...size] as [number, number];
        this.initializeBoard(this._size);
    }

    get board(): BoardTile[][] {
        return this._board.map((row) => row.map((cell) => ({ ...cell.value.boardTile })));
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
                        const tile: VisualBoardTile = {
                            boardTile: { ...cell },
                            isHighlighted: false,
                            isPath: false,
                            isAction: false,
                            isPopup: false,
                        };
                        this._board[y][x].next(tile);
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
        return this._board[coords.y][coords.x].value.boardTile.type;
    }

    getTileItem(coords: Coords): ItemType {
        return this._board[coords.y][coords.x].value.boardTile.item;
    }

    getTileAvatar(coords: Coords): number | undefined {
        return this._board[coords.y][coords.x].value.avatar;
    }

    getTileIsHighlighted(coords: Coords): boolean {
        return this._board[coords.y][coords.x].value.isHighlighted;
    }

    getTileIsPath(coords: Coords): boolean {
        return this._board[coords.y][coords.x].value.isPath;
    }

    getTileIsAction(coords: Coords): boolean {
        return this._board[coords.y][coords.x].value.isAction;
    }

    updateTileType(coords: Coords, type: TileType): void {
        const tile: BehaviorSubject<VisualBoardTile> = this._board[coords.y][coords.x];
        tile.next({
            ...tile.value,
            boardTile: { ...tile.value.boardTile, type },
        });
    }

    updateTileItem(coords: Coords, item: ItemType): void {
        const tile: BehaviorSubject<VisualBoardTile> = this._board[coords.y][coords.x];
        tile.next({
            ...tile.value,
            boardTile: { ...tile.value.boardTile, item },
        });
    }

    updateTileAvatar(coords: Coords, avatar: number): void {
        const tile: BehaviorSubject<VisualBoardTile> = this._board[coords.y][coords.x];
        tile.next({
            ...tile.value,
            boardTile: { ...tile.value.boardTile },
            avatar,
        });
    }

    updateTileIsHighlighted(coords: Coords, isHighlighted: boolean): void {
        const tile: BehaviorSubject<VisualBoardTile> = this._board[coords.y][coords.x];
        tile.next({
            ...tile.value,
            boardTile: { ...tile.value.boardTile },
            isHighlighted,
        });
    }

    updateTileIsPopup(coords: Coords, isPopup: boolean) {
        const tile: BehaviorSubject<VisualBoardTile> = this._board[coords.y][coords.x];
        tile.next({
            ...tile.value,
            boardTile: { ...tile.value.boardTile },
            isPopup,
        });
    }

    updateTileIsPath(coords: Coords, isPath: boolean): void {
        const tile: BehaviorSubject<VisualBoardTile> = this._board[coords.y][coords.x];
        tile.next({
            ...tile.value,
            boardTile: { ...tile.value.boardTile },
            isPath,
        });
    }

    updateTileIsAction(coords: Coords, isAction: boolean): void {
        const tile: BehaviorSubject<VisualBoardTile> = this._board[coords.y][coords.x];
        tile.next({
            ...tile.value,
            boardTile: { ...tile.value.boardTile },
            isAction,
        });
    }

    removeTileAvatar(coords: Coords): void {
        const tile: BehaviorSubject<VisualBoardTile> = this._board[coords.y][coords.x];
        const visualBoardTile = { ...tile.value, boardTile: { ...tile.value.boardTile } };
        delete visualBoardTile.avatar;
        tile.next({ ...visualBoardTile });
    }

    getObservable(coords: Coords): Observable<VisualBoardTile> {
        return this._board[coords.y][coords.x].asObservable();
    }

    private initializeBoard(size: readonly [x: number, y: number]): void {
        const [x, y] = size;
        if (Object.values(ValidBoardSizes).some(([validX, validY]) => validX === x && validY === y)) {
            this._board = Array.from({ length: x }, () =>
                Array.from({ length: y }, () => {
                    const tile: VisualBoardTile = {
                        boardTile: { type: TileType.BASE, item: ItemType.NONE },
                        isHighlighted: false,
                        isPath: false,
                        isAction: false,
                        isPopup: false,
                    };
                    return new BehaviorSubject<VisualBoardTile>(tile);
                }),
            );
        } else {
            throw new Error('Invalid board size');
        }
    }
}
