import { Injectable, inject } from '@angular/core';
import { Board } from '@app/classes/board';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import {
    BoardSizeKey,
    GAMEPLAY_ITEMS,
    GameMode,
    GameSizeConfig,
    ItemType,
    TERRAIN_TILES,
    TileType,
    ValidBoardSizes,
    cloneGameInfo,
    getGenericGameinfo,
    getInitializedItemRecord,
} from '@common/constants';
import { BoardTile, Coords, GameInfo, GameInfoHttpResponse, GameSize } from '@common/interfaces';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardService {
    private readonly communicationService = inject(CommunicationService);

    private randomItemCount$: BehaviorSubject<number>;
    private startItemCount$: BehaviorSubject<number>;
    private screenshotSubject: Subject<void>;

    private currentBoard: Board;

    private initialGameInfo: GameInfo;
    private gameInfo: GameInfo;

    private sizeConfig: GameSize;
    private itemCount: Record<ItemType, number>;
    private totalItemCount: number;
    private itemsRequired: Record<ItemType, number>;
    private isItemAtCap: Record<ItemType, BehaviorSubject<boolean>>;

    constructor() {
        this.itemsRequired = getInitializedItemRecord(() => 1);
        this.isItemAtCap = getInitializedItemRecord(() => new BehaviorSubject(false));
        this.randomItemCount$ = new BehaviorSubject(0);
        this.startItemCount$ = new BehaviorSubject(0);
        this.screenshotSubject = new Subject();
    }

    get name(): string {
        return this.gameInfo.name;
    }

    get description(): string {
        return this.gameInfo.description;
    }

    get board(): BoardTile[][] {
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

    get gamemode(): GameMode {
        return this.gameInfo.gameMode;
    }

    setGameId(id: string) {
        this.gameInfo._id = id;
    }

    screenshotBoard() {
        this.screenshotSubject.next();
    }

    uploadImage(blob: Blob) {
        const file = new File([blob], `${this.gameInfo._id}.png`, { type: 'image/jpeg' });
        return this.communicationService.uploadImage(file);
    }

    saveGameInfo(name: string, description: string): Observable<GameInfoHttpResponse> {
        this.gameInfo.board = this.currentBoard.board;
        this.gameInfo.name = name;
        this.gameInfo.description = description;
        this.gameInfo.imageLink = '../../../assets/logo.png';

        return this.gameInfo._id ? this.communicationService.updateGame(this.gameInfo) : this.communicationService.saveGame(this.gameInfo);
    }

    /// //////////////////////////////////////////////////////
    resetBoard() {
        this.gameInfo = { ...this.initialGameInfo };
        const itemCoords = this.currentBoard.loadBoard(this.gameInfo.board);
        this.loadItems(itemCoords);
        this.reloadItemsInfo();
    }

    getItemObservable(item: ItemType): Observable<boolean> {
        return this.isItemAtCap[item];
    }

    getScreenshotObservable() {
        return this.screenshotSubject.asObservable();
    }

    getItemCountObservable(type: ItemType): Observable<number> | null {
        let observable: Observable<number> | null = null;

        if (type === ItemType.RAND) observable = this.randomItemCount$.asObservable();
        else if (type === ItemType.START) observable = this.startItemCount$.asObservable();

        return observable;
    }

    /// ///////////////////////////////////////////////////////
    loadBoard(gameInfo: GameInfo) {
        this.initialGameInfo = cloneGameInfo(gameInfo);
        this.gameInfo = gameInfo;
        this.initializeConfig();
        const itemCoords = this.currentBoard.loadBoard(gameInfo.board);
        this.loadItems(itemCoords);
    }

    loadEmptyBoard(size: BoardSizeKey, gamemode: GameMode) {
        this.gameInfo = getGenericGameinfo(size, gamemode);
        this.initializeConfig();
        this.gameInfo.board = this.currentBoard.board;
        this.initialGameInfo = cloneGameInfo(this.gameInfo);
    }

    hasTileObject(coords: Coords) {
        return this.currentBoard.getTileItem(coords) !== ItemType.NONE;
    }

    updateTileType(coords: Coords, type: TileType) {
        if (!TERRAIN_TILES.includes(type) && this.currentBoard.getTileItem(coords) !== ItemType.NONE) {
            this.updateTileItem(coords, ItemType.NONE);
        }
        this.currentBoard.updateTileType(coords, type);
    }

    updateTileItem(coords: Coords, item: ItemType) {
        if (!this.isItemAtCap[item].value && TERRAIN_TILES.includes(this.getTileType(coords))) {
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

    getTileObservable(coords: Coords): Observable<BoardTile> {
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

    private loadItems(itemCoords: [Coords, ItemType][]) {
        for (const [coord, item] of itemCoords) this.updateTileItem(coord, item);
    }

    private initializeConfig() {
        this.currentBoard = new Board(ValidBoardSizes[this.gameInfo.size]);
        this.sizeConfig = GameSizeConfig[this.gameInfo.size];
        this.setItemCountRequirements();
        this.reloadItemsInfo();
    }

    private reloadItemsInfo() {
        this.itemCount = getInitializedItemRecord(() => 0);
        this.totalItemCount = 0;
        this.updateStackableItemsView();
        this.resetItemCap();
    }

    private resetItemCap() {
        Object.values(this.isItemAtCap).forEach((val) => val.next(false));
    }

    private isItemMoveValid(coords: Coords): boolean {
        return TERRAIN_TILES.includes(this.getTileType(coords));
    }

    private setItemCountRequirements() {
        this.itemsRequired[ItemType.RAND] = this.sizeConfig.maxItems;
        this.itemsRequired[ItemType.START] = this.sizeConfig.maxPlayers;
        this.itemsRequired[ItemType.FLAG] = this.gameInfo.gameMode === GameMode.CTF ? 1 : 0;
    }

    private updateItemsState(coords: Coords, item: ItemType) {
        const itemAtCoords = this.currentBoard.getTileItem(coords);

        if (itemAtCoords !== ItemType.NONE) this.reduceItemCount(itemAtCoords);

        if (item !== ItemType.NONE) this.increaseItemCount(item);

        this.updateStackableItemsView();
    }

    private updateStackableItemsView() {
        const startItemsLeft = this.sizeConfig.maxPlayers - this.itemCount[ItemType.START];
        if (this.startItemCount$.value !== startItemsLeft) this.startItemCount$.next(startItemsLeft);

        const randomItemsLeft = this.sizeConfig.maxItems - this.totalItemCount;
        if (this.randomItemCount$.value !== randomItemsLeft) this.randomItemCount$.next(randomItemsLeft);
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
