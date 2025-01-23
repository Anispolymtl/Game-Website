import { Injectable } from '@angular/core';
import { Board } from '@app/classes/board';
import { Tile } from '@app/classes/tile';
import { TileType } from '@common/constants';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class BoardService {
    private currentBoard = new Board("Test Board", [15, 15]);

    constructor() {}

    updateBoard(coords: [x: number, y: number], type: TileType) {
        this.currentBoard.updateTileType(coords, type);
    }

    getTileObservable(x: number, y: number): Observable<Tile> {
        return this.currentBoard.getObservable(x, y);
    }

    get board(): Tile[][] {
        return this.currentBoard.board;
    }

    get size(): [number, number] {
        return this.currentBoard.size;
    }

    get width(): number {
        return this.currentBoard.width;
    }

    get height(): number {
        return this.currentBoard.height;
    }
}
