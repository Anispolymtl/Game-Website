import { Injectable } from '@angular/core';
import { Board } from '@app/classes/board';
import { Observable } from 'rxjs';
import { TILE_TYPE } from 'src/constants';

@Injectable({
    providedIn: 'root'
})
export class BoardService {
    private currentBoard = new Board("Test Board", [10, 10]);

    constructor() {}

    updateBoard(coords: [x: number, y: number], type: TILE_TYPE) {
        this.currentBoard.updateBoard(coords, type);
    }

    getTileObservable(x: number, y: number): Observable<TILE_TYPE> {
        return this.currentBoard.getObservable(x, y);
    }

    get board(): TILE_TYPE[][] {
        return this.currentBoard.board;
    }

    get size(): [number, number] {
        return this.currentBoard.validSizes;
    }

    get width(): number {
        return this.currentBoard.width;
    }

    get height(): number {
        return this.currentBoard.height;
    }
}
