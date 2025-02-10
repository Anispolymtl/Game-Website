import { Injectable, inject } from '@angular/core';
import { Board } from '@app/classes/board';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generatior/generic-object-generator.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { BoardSizeKey, GameMode, GameSizeConfig, ItemType, TileType, ValidBoardSizes } from '@common/constants';
import { BoardTile, Coords, GameInfo, GameSize, Log } from '@common/interfaces';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BoardService {
    gameInfo: GameInfo;
    sizeConfig: GameSize;

    private currentBoard: Board;

    private initialGameInfo: GameInfo;

    private readonly communicationService: CommunicationService;
    private readonly itemStateService: ItemStateService;
    private readonly genericTypeGenerator: GenericObjectGeneratorService;

    constructor() {
        this.communicationService = inject(CommunicationService);
        this.itemStateService = inject(ItemStateService);
        this.genericTypeGenerator = inject(GenericObjectGeneratorService);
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

    saveGameInfo(name: string, description: string): Observable<Log[]> {
        this.gameInfo.board = this.currentBoard.board;
        this.gameInfo.name = name;
        this.gameInfo.description = description;
        this.gameInfo.imageLink = '../../../assets/logo.png';

        return this.gameInfo._id ? this.communicationService.updateGame(this.gameInfo) : this.communicationService.saveGame(this.gameInfo);
    }

    resetBoard() {
        this.gameInfo = { ...this.initialGameInfo };
        const itemCoords = this.currentBoard.loadBoard(this.gameInfo.board);
        this.itemStateService.loadItems(itemCoords);
    }

    loadBoard(gameInfo: GameInfo) {
        this.gameInfo = gameInfo;
        this.initializeConfig();
        const itemCoords = this.currentBoard.loadBoard(gameInfo.board);
        this.itemStateService.loadItems(itemCoords);
    }

    loadEmptyBoard(size: BoardSizeKey, gamemode: GameMode) {
        this.gameInfo = this.genericTypeGenerator.getGenericGameinfo(size, gamemode);
        this.initializeConfig();
        this.gameInfo.board = this.currentBoard.board;
        this.itemStateService.loadItems();
    }

    hasTileObject(coords: Coords) {
        return this.currentBoard.getTileItem(coords) !== ItemType.NONE;
    }

    updateTileItem(coords: Coords, item: ItemType) {
        this.currentBoard.updateTileItem(coords, item);
    }

    updateTileType(coords: Coords, type: TileType) {
        this.currentBoard.updateTileType(coords, type);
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

    private initializeConfig() {
        this.currentBoard = new Board(ValidBoardSizes[this.gameInfo.size]);
        this.sizeConfig = GameSizeConfig[this.gameInfo.size];
        this.initialGameInfo = this.genericTypeGenerator.cloneGameInfo(this.gameInfo);
        this.itemStateService.initialize(this.maxPlayers, this.maxItems, this.gameMode);
    }
}
