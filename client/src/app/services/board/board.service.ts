import { HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Board } from '@app/classes/board';
import { VisualBoardTile } from '@app/interfaces/interfaces';
import { CommunicationService } from '@app/services/communication/communication.service';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generator/generic-object-generator.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { BoardSizeKey, GameSizeConfig, ValidBoardSizes } from '@common/constants';
import { GameMode, ItemType, TileType } from '@common/enums';
import { BoardTile, Coords, GameInfo, GameInfoHttpResponse, GameSize } from '@common/interfaces';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardService {
    gameInfo: GameInfo;
    sizeConfig: GameSize;
    private currentBoard: Board;

    private initialGameInfo: GameInfo;

    private screenshotSubject: Subject<void>;

    private readonly communicationService: CommunicationService;
    private readonly itemStateService: ItemStateService;
    private readonly genericTypeGenerator: GenericObjectGeneratorService;

    constructor() {
        this.communicationService = inject(CommunicationService);
        this.itemStateService = inject(ItemStateService);
        this.genericTypeGenerator = inject(GenericObjectGeneratorService);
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

    get gameMode(): GameMode {
        return this.gameInfo.gameMode;
    }

    get maxPlayers(): number {
        return this.sizeConfig.maxPlayers;
    }

    get maxItems(): number {
        return this.sizeConfig.maxItems;
    }

    setGameId(id: string): void {
        this.gameInfo._id = id;
    }

    moveAvatar(start: Coords, end: Coords, avatar: number): void {
        const avatarAtTile = this.currentBoard.getTileAvatar(start);
        if (avatarAtTile === avatar) this.currentBoard.removeTileAvatar(start);
        this.currentBoard.updateTileAvatar(end, avatar);
    }

    screenshotBoard(): void {
        this.screenshotSubject.next();
    }

    uploadImage(blob: Blob): Observable<HttpResponse<void>> {
        const file = new File([blob], `${this.gameInfo._id}.webp`, { type: 'image/webp' });
        return this.communicationService.uploadImage(file);
    }

    saveGameInfo(name: string, description: string): Observable<GameInfoHttpResponse> {
        this.gameInfo.board = this.currentBoard.board;
        this.gameInfo.name = name;
        this.gameInfo.modifDate = new Date();
        this.gameInfo.description = description;

        return this.gameInfo._id ? this.communicationService.updateGame(this.gameInfo) : this.communicationService.saveGame(this.gameInfo);
    }

    resetBoard(): void {
        this.gameInfo = { ...this.initialGameInfo };
        const itemCoords = this.currentBoard.loadBoard(this.gameInfo.board);
        this.itemStateService.loadItems(itemCoords);
    }

    getScreenshotObservable(): Observable<void> {
        return this.screenshotSubject.asObservable();
    }

    loadGameInfo(gameInfo: GameInfo): void {
        this.gameInfo = gameInfo;
        this.initializeConfig();
        const items = this.currentBoard.loadBoard(gameInfo.board);
        this.postConfig(items);
    }

    loadEmptyGameInfo(size: BoardSizeKey, gameMode: GameMode): void {
        this.gameInfo = this.genericTypeGenerator.getGenericGameInfo(size, gameMode);
        this.initializeConfig();
        this.gameInfo.board = this.currentBoard.board;
        this.postConfig();
    }

    loadBoard(board: BoardTile[][], size: BoardSizeKey, gameMode: GameMode) {
        this.gameInfo = this.genericTypeGenerator.getGenericGameInfo(size, gameMode);
        this.initializeConfig();
        this.gameInfo.board = board;
        const items = this.currentBoard.loadBoard(board);
        this.postConfig(items);
    }

    updateTileItem(coords: Coords, item: ItemType): void {
        this.currentBoard.updateTileItem(coords, item);
    }

    updateTileType(coords: Coords, type: TileType): void {
        this.currentBoard.updateTileType(coords, type);
    }

    updateAvatar(coords: Coords, avatar: number): void {
        this.currentBoard.updateTileAvatar(coords, avatar);
    }

    removeAvatar(coords: Coords): void {
        this.currentBoard.removeTileAvatar(coords);
    }

    updateIsHighlighted(coords: Coords, isHighlighted: boolean): void {
        this.currentBoard.updateTileIsHighlighted(coords, isHighlighted);
    }

    updateIsPopup(coords: Coords, isPopup: boolean) {
        this.currentBoard.updateTileIsPopup(coords, isPopup);
    }

    updateIsPath(coords: Coords, isPath: boolean): void {
        this.currentBoard.updateTileIsPath(coords, isPath);
    }

    updateIsAction(coords: Coords, isAction: boolean): void {
        this.currentBoard.updateTileIsAction(coords, isAction);
    }

    getTileObservable(coords: Coords): Observable<VisualBoardTile> {
        return this.currentBoard.getObservable(coords);
    }

    getTileType(coords: Coords): TileType {
        return this.currentBoard.getTileType(coords);
    }

    getTileAvatar(coords: Coords): number | undefined {
        return this.currentBoard.getTileAvatar(coords);
    }

    getTileItem(coords: Coords): ItemType {
        return this.currentBoard.getTileItem(coords);
    }

    getIsHighlighted(coords: Coords): boolean {
        return this.currentBoard.getTileIsHighlighted(coords);
    }

    getIsPath(coords: Coords): boolean {
        return this.currentBoard.getTileIsPath(coords);
    }

    getIsAction(coords: Coords): boolean {
        return this.currentBoard.getTileIsAction(coords);
    }

    private initializeConfig(): void {
        this.currentBoard = new Board(ValidBoardSizes[this.gameInfo.size]);
        this.sizeConfig = GameSizeConfig[this.gameInfo.size];
        this.itemStateService.initialize(this.maxPlayers, this.maxItems, this.gameMode);
    }

    private postConfig(items: ItemType[] = []): void {
        sessionStorage.setItem('game-info', JSON.stringify(this.gameInfo));
        this.itemStateService.loadItems(items);
        this.initialGameInfo = this.genericTypeGenerator.cloneGameInfo(this.gameInfo);
    }
}
