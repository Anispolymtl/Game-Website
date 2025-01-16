import { Injectable } from '@angular/core';
import { Board } from '@app/classes/board';
import { TILE_TYPE } from 'src/constants';

@Injectable({
    providedIn: 'root'
})
export class BoardService {
    private currentBoard = new Board("Test Board", [10, 10]);

    constructor() {}

    updateBoard(x: number, y: number, type: TILE_TYPE) {
        this.currentBoard.updateBoard(x, y, type);
    }

    get getBoard(): TILE_TYPE[][] {
        return this.currentBoard.getBoard;
    }
}
