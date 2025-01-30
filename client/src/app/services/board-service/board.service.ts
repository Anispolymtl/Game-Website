import { Injectable } from '@angular/core';
import { Board } from '@app/classes/board';
import { Tile } from '@app/classes/tile';
import { Coords } from '@app/interfaces/coords';
import { ItemType, TileType, ValidBoardSizes } from '@common/constants';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardService {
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

    hasTileObject(coords: Coords) {
        return this.currentBoard.getTileItem(coords) !== ItemType.NONE;
    }

    updateTileType(coords: Coords, type: TileType) {
        this.currentBoard.updateTileType(coords, type);
    }

    updateTileItem(coords: Coords, item: ItemType) {
        this.currentBoard.updateTileItem(coords, item);
    }

    getTileObservable(coords: Coords): Observable<Tile> {
        return this.currentBoard.getObservable(coords);
    }

    getTileType(coords: Coords): TileType {
        return this.currentBoard.getTileType(coords);
    }

    getTileItem(coords: Coords): ItemType {
        return this.currentBoard.getTileItem(coords);
    }

    reverseDoorState(coords: Coords) {
        const tileType = this.getTileType(coords);
        const newDoorState = tileType === TileType.DOOR ? TileType.OPENED_DOOR : TileType.DOOR;
        this.updateTileType(coords, newDoorState);
    }

    isTileDoor(coords: Coords) {
        const tile = this.getTileType(coords);
        return tile === TileType.DOOR || tile === TileType.OPENED_DOOR;
    }
}
