import { HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Board } from '@app/classes/board';
import { VisualBoardTile } from '@app/interfaces/interfaces';
import { CommunicationService } from '@app/services/communication/communication.service';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generator/generic-object-generator.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { BoardSizeKey, GAME_SIZE_CONFIG, VALID_BOARD_SIZES } from '@common/constants';
import { GameMode, ItemType, TileType } from '@common/enums';
import { BoardTile, Coords, GameInfo, GameInfoHttpResponse, GameSize } from '@common/interfaces';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardService {
    sizeConfig: GameSize;

    private _gameInfo: GameInfo;
    private _currentBoard: Board;
    private _initialGameInfo: GameInfo;
    private _screenshotSubject: Subject<void>;

    private readonly communicationService: CommunicationService;
    private readonly itemStateService: ItemStateService;
    private readonly genericTypeGenerator: GenericObjectGeneratorService;

    constructor() {
        this.communicationService = inject(CommunicationService);
        this.itemStateService = inject(ItemStateService);
        this.genericTypeGenerator = inject(GenericObjectGeneratorService);
        this._screenshotSubject = new Subject();
    }

    get name(): string {
        return this._gameInfo.name;
    }

    get description(): string {
        return this._gameInfo.description;
    }

    get board(): BoardTile[][] {
        return this._currentBoard.board;
    }

    get size(): [number, number] {
        return this._currentBoard.size;
    }

    get width(): number {
        return this._currentBoard.width;
    }

    get height(): number {
        return this._currentBoard.height;
    }

    get gameMode(): GameMode {
        return this._gameInfo.gameMode;
    }

    get maxPlayers(): number {
        return this.sizeConfig.maxPlayers;
    }

    get maxItems(): number {
        return this.sizeConfig.maxItems;
    }

    get gameInfo(): GameInfo {
        return this._gameInfo;
    }

    setGameId(id: string): void {
        this._gameInfo._id = id;
    }

    moveAvatar(start: Coords, end: Coords, avatar: number): void {
        const avatarAtTile = this._currentBoard.getTileAvatar(start);
        if (avatarAtTile === avatar) this._currentBoard.removeTileAvatar(start);
        this._currentBoard.updateTileAvatar(end, avatar);
    }

    screenshotBoard(): void {
        this._screenshotSubject.next();
    }

    uploadImage(blob: Blob): Observable<HttpResponse<void>> {
        const file = new File([blob], `${this._gameInfo._id}.webp`, { type: 'image/webp' });
        return this.communicationService.uploadImage(file);
    }

    saveGameInfo(name: string, description: string): Observable<GameInfoHttpResponse> {
        this._gameInfo.board = this._currentBoard.board;
        this._gameInfo.name = name;
        this._gameInfo.modifDate = new Date();
        this._gameInfo.description = description;

        return this._gameInfo._id ? this.communicationService.updateGame(this._gameInfo) : this.communicationService.saveGame(this._gameInfo);
    }

    resetBoard(): void {
        this._gameInfo = { ...this._initialGameInfo };
        const itemCoords = this._currentBoard.loadBoard(this._gameInfo.board);
        this.itemStateService.loadItems(itemCoords);
    }

    getScreenshotObservable(): Observable<void> {
        return this._screenshotSubject.asObservable();
    }

    loadGameInfo(gameInfo: GameInfo): void {
        this._gameInfo = gameInfo;
        this.initializeConfig();
        const items = this._currentBoard.loadBoard(gameInfo.board);
        this.postConfig(items);
    }

    loadEmptyGameInfo(size: BoardSizeKey, gameMode: GameMode): void {
        this._gameInfo = this.genericTypeGenerator.getGenericGameInfo(size, gameMode);
        this.initializeConfig();
        this._gameInfo.board = this._currentBoard.board;
        this.postConfig();
    }

    loadBoard(board: BoardTile[][], size: BoardSizeKey, gameMode: GameMode): void {
        this._gameInfo = this.genericTypeGenerator.getGenericGameInfo(size, gameMode);
        this.initializeConfig();
        this._gameInfo.board = board;
        const items = this._currentBoard.loadBoard(board);
        this.postConfig(items);
    }

    updateTileItem(coords: Coords, item: ItemType): void {
        this._currentBoard.updateTileItem(coords, item);
    }

    updateTileType(coords: Coords, type: TileType): void {
        this._currentBoard.updateTileType(coords, type);
    }

    updateAvatar(coords: Coords, avatar: number): void {
        this._currentBoard.updateTileAvatar(coords, avatar);
    }

    removeAvatar(coords: Coords): void {
        this._currentBoard.removeTileAvatar(coords);
    }

    updateIsHighlighted(coords: Coords, isHighlighted: boolean): void {
        this._currentBoard.updateTileIsHighlighted(coords, isHighlighted);
    }

    updateIsPopup(coords: Coords, isPopup: boolean): void {
        this._currentBoard.updateTileIsPopup(coords, isPopup);
    }

    updateIsPath(coords: Coords, isPath: boolean): void {
        this._currentBoard.updateTileIsPath(coords, isPath);
    }

    updateIsAction(coords: Coords, isAction: boolean): void {
        this._currentBoard.updateTileIsAction(coords, isAction);
    }

    getTileObservable(coords: Coords): Observable<VisualBoardTile> {
        return this._currentBoard.getObservable(coords);
    }

    getTileType(coords: Coords): TileType {
        return this._currentBoard.getTileType(coords);
    }

    getTileAvatar(coords: Coords): number | undefined {
        return this._currentBoard.getTileAvatar(coords);
    }

    getTileItem(coords: Coords): ItemType {
        return this._currentBoard.getTileItem(coords);
    }

    private initializeConfig(): void {
        this._currentBoard = new Board(VALID_BOARD_SIZES[this._gameInfo.size]);
        this.sizeConfig = GAME_SIZE_CONFIG[this._gameInfo.size];
        this.itemStateService.initialize(this.maxPlayers, this.maxItems, this.gameMode);
    }

    private postConfig(items: ItemType[] = []): void {
        sessionStorage.setItem('game-info', JSON.stringify(this._gameInfo));
        this.itemStateService.loadItems(items);
        this._initialGameInfo = this.genericTypeGenerator.cloneGameInfo(this._gameInfo);
    }
}
