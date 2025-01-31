import { Injectable } from '@angular/core';
import { Board } from '@app/classes/board';
import { Tile } from '@app/classes/tile';
import { Coords } from '@app/interfaces/coords';
import { BoardSizeKey, GAMEPLAY_ITEMS, GameSizeConfig, Gamemode, ItemType, TileType, ValidBoardSizes } from '@common/constants';
import { GameSize } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardService {
    private currentBoard: Board;

    // Ask if we need to put an interface for minmax
    private sizeConfig: GameSize;
    private gameMode: Gamemode;
    private itemCount: Record<ItemType, number>;
    private totalItemCount: number;
    private itemsRequired: Record<ItemType, number>;
    private isItemAtCap: Record<ItemType, BehaviorSubject<boolean>>;

    constructor() {
        this.itemsRequired = this.getInitializedItemRecord(1);
        this.isItemAtCap = this.getInitializedItemCap(false);
        this.loadEmptyBoard('MEDIUM', Gamemode.CTF);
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

    get gamemode(): Gamemode {
        return this.gameMode;
    }

    getItemObservable(item: ItemType): Observable<boolean> {
        return this.isItemAtCap[item];
    }

    // loadBoard(info: GameInfo) {

    // }

    loadEmptyBoard(size: BoardSizeKey, gamemode: Gamemode) {
        this.currentBoard = new Board('Test Board', ValidBoardSizes[size]);
        this.sizeConfig = GameSizeConfig[size];
        this.gameMode = gamemode;
        this.itemCount = this.getInitializedItemRecord(0);
        this.setItemCountRequirements();
        this.totalItemCount = 0;
    }

    hasTileObject(coords: Coords) {
        return this.currentBoard.getTileItem(coords) !== ItemType.NONE;
    }

    updateTileType(coords: Coords, type: TileType) {
        if (this.isStructureTile(type) && this.currentBoard.getTileItem(coords) !== ItemType.NONE)
            this.updateTileItem(coords, ItemType.NONE);
        this.currentBoard.updateTileType(coords, type);
    }

    updateTileItem(coords: Coords, item: ItemType) {
        if (!this.isItemAtCap[item].value && !this.isStructureTile(this.getTileType(coords))) {
            this.updateItemsState(coords, item);
            this.currentBoard.updateTileItem(coords, item);
        }
    }

    moveItem(initCoords: Coords, finalCoords: Coords) {
        const item = this.getTileItem(initCoords);
        if (this.isItemMoveValid(finalCoords)) {
            this.updateTileItem(initCoords, ItemType.NONE);
            this.updateTileItem(finalCoords, item);
        }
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

    private isItemMoveValid(coords: Coords): boolean {
        return !this.isStructureTile(this.getTileType(coords));
    }

    private isStructureTile(type: TileType): boolean {
        return type === TileType.DOOR || type === TileType.OPENED_DOOR || type === TileType.WALL;
    }

    // Ask how to do this better without code dupe
    private getInitializedItemRecord(value: number) {
        const newRecord = {} as Record<ItemType, number>;

        for (const itemType of Object.values(ItemType)) {
            if (typeof itemType === 'number') {
                newRecord[itemType] = value;
            }
        }

        return newRecord;
    }

    private getInitializedItemCap(state: boolean) {
        const newRecord = {} as Record<ItemType, BehaviorSubject<boolean>>;

        for (const itemType of Object.values(ItemType)) {
            if (typeof itemType === 'number') {
                newRecord[itemType] = new BehaviorSubject(state);
            }
        }

        return newRecord;
    }

    private setItemCountRequirements() {
        this.itemsRequired[ItemType.RAND] = this.sizeConfig.maxItems;
        this.itemsRequired[ItemType.START] = this.sizeConfig.maxPlayers;
        this.itemsRequired[ItemType.FLAG] = this.gameMode === Gamemode.CTF ? 1 : 0;
    }

    private updateItemsState(coords: Coords, item: ItemType) {
        const itemAtCoords = this.currentBoard.getTileItem(coords);

        if (itemAtCoords !== ItemType.NONE) this.reduceItemCount(itemAtCoords);

        if (item !== ItemType.NONE) this.increaseItemCount(item);
    }

    private reduceItemCount(item: ItemType) {
        this.itemCount[item]--;

        if (this.isGameplayItem(item) && this.totalItemCount-- === this.sizeConfig.maxItems) this.updateGameplayItemsState();
        else this.isItemAtCap[item].next(false);
    }

    private increaseItemCount(item: ItemType) {
        this.itemCount[item]++;

        if (this.isGameplayItem(item) && ++this.totalItemCount === this.sizeConfig.maxItems) {
            this.updateGameplayItemsState();
        } else if (this.itemCount[item] === this.itemsRequired[item]) this.isItemAtCap[item].next(true);
    }

    private updateGameplayItemsState() {
        for (const item of GAMEPLAY_ITEMS) {
            this.isItemAtCap[item].next(this.totalItemCount === this.sizeConfig.maxItems || this.itemCount[item] === this.itemsRequired[item]);
        }
    }

    private isGameplayItem(item: ItemType) {
        return GAMEPLAY_ITEMS.includes(item);
    }
}
