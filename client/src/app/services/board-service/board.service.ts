import { Injectable, inject } from '@angular/core';
import { Board } from '@app/classes/board';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import {
    BoardSizeKey,
    GameMode,
    GameSizeConfig,
    ItemType,
    TERRAIN_TILES,
    TileType,
    ValidBoardSizes
} from '@common/constants';
import { BoardTile, Coords, GameInfo, GameSize, Log } from '@common/interfaces';
import { Observable } from 'rxjs';
import { ItemStateService } from '../item-state/item-state.service';
import { GenericTypeGeneratorService } from '../generic-type-generatior/generic-type-generator.service';

@Injectable({
    providedIn: 'root',
})
export class BoardService {
    private readonly communicationService = inject(CommunicationService);
    private readonly itemStateService = inject(ItemStateService);
    private readonly genericTypeGenerator = inject(GenericTypeGeneratorService);

    private currentBoard: Board;

    private initialGameInfo: GameInfo;

    gameInfo: GameInfo;
    sizeConfig: GameSize;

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

    /// //////////////////////////////////////////////////////
    resetBoard() {
        this.gameInfo = { ...this.initialGameInfo };
        const itemCoords = this.currentBoard.loadBoard(this.gameInfo.board);
        this.itemStateService.loadItems(itemCoords);
        this.itemStateService.reset();
    }


    /// ///////////////////////////////////////////////////////
    loadBoard(gameInfo: GameInfo) {
        this.initialGameInfo = this.genericTypeGenerator.cloneGameInfo(gameInfo);
        this.gameInfo = gameInfo;
        this.initializeConfig();
        const itemCoords = this.currentBoard.loadBoard(gameInfo.board);
        this.itemStateService.loadItems(itemCoords);
    }

    loadEmptyBoard(size: BoardSizeKey, gamemode: GameMode) {
        this.gameInfo = this.genericTypeGenerator.getGenericGameinfo(size, gamemode);
        this.initializeConfig();
        this.gameInfo.board = this.currentBoard.board;
        this.initialGameInfo = this.genericTypeGenerator.cloneGameInfo(this.gameInfo);
    }

    hasTileObject(coords: Coords) {
        return this.currentBoard.getTileItem(coords) !== ItemType.NONE;
    }

    updateTileItem(coords: Coords, item: ItemType) {
        this.currentBoard.updateTileItem(coords, item);
    }

    updateTileType(coords: Coords, type: TileType) {
        if (!TERRAIN_TILES.includes(type) && this.currentBoard.getTileItem(coords) !== ItemType.NONE) {
            this.updateTileItem(coords, ItemType.NONE);
        }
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
        this.itemStateService.initialize(this.maxPlayers, this.maxItems, this.gameMode);
    }
}
