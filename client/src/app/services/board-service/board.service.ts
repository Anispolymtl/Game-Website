import { Injectable } from '@angular/core';
import { Board } from '@app/classes/board';
import { Tile } from '@app/classes/tile';
import { Coords } from '@app/interfaces/coords';
import { TileType, ValidBoardSizes } from '@common/constants';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardService {

   // private newBoardSize: [number, number] = [0,0];

    private currentBoard = new Board('Test Board', ValidBoardSizes.MEDIUM);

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

    updateBoard(coords: Coords, type: TileType) {
        this.currentBoard.updateTileType(coords, type);
    }

    getTileObservable(coords: Coords): Observable<Tile> {
        return this.currentBoard.getObservable(coords);
    }

    getTileType(coords: Coords): TileType {
        return this.currentBoard.getTileType(coords);
    }
}
