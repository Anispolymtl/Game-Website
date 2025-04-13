import { HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Board } from '@app/classes/board';
import { VisualBoardTile } from '@app/interfaces/interfaces';
import { CommunicationService } from '@app/services/communication/communication.service';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generator/generic-object-generator.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { BoardSizeKey } from '@common/constants';
import { GameMode, ItemType, TileType } from '@common/enums';
import { BoardTile, Coords, GameInfo } from '@common/interfaces';
import { Observable, of } from 'rxjs';
import { BoardService } from './board.service';

describe('BoardService', () => {
    let service: BoardService;
    let mockCommunicationService: jasmine.SpyObj<CommunicationService>;
    let mockItemStateService: jasmine.SpyObj<ItemStateService>;
    let mockGenericObjectGeneratorService: jasmine.SpyObj<GenericObjectGeneratorService>;
    const WIDTH_BOARD = 10;
    const HEIGHT_BOARD = 10;
    const TEST_BOARD_SIZE: [number, number] = [WIDTH_BOARD, HEIGHT_BOARD];
    const HTTP_STATUS_OK = 200;

    beforeEach(() => {
        mockCommunicationService = jasmine.createSpyObj('CommunicationService', ['uploadImage', 'updateGame', 'saveGame']);
        mockItemStateService = jasmine.createSpyObj('ItemStateService', ['initialize', 'loadItems']);
        mockGenericObjectGeneratorService = jasmine.createSpyObj('GenericObjectGeneratorService', ['cloneGameInfo', 'getGenericGameInfo']);

        TestBed.configureTestingModule({
            providers: [
                { provide: CommunicationService, useValue: mockCommunicationService },
                { provide: ItemStateService, useValue: mockItemStateService },
                { provide: GenericObjectGeneratorService, useValue: mockGenericObjectGeneratorService },
            ],
        });
        service = TestBed.inject(BoardService);

        service.gameInfo = {
            _id: '',
            name: 'Test Game',
            visibility: false,
            description: 'Test Description',
            board: [[]],
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            size: 'SMALL',
        };
        service['initializeConfig']();
    });

    afterEach(() => {
        mockItemStateService.loadItems.calls.reset();
        mockGenericObjectGeneratorService.getGenericGameInfo.calls.reset();
        mockGenericObjectGeneratorService.cloneGameInfo.calls.reset();
        mockItemStateService.initialize.calls.reset();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should set game ID', () => {
        service.setGameId('123');
        expect(service.gameInfo._id).toBe('123');
    });

    it('should trigger screenshot event', () => {
        const screenshotSpy = jasmine.createSpy();
        service.getScreenshotObservable().subscribe(screenshotSpy);
        service.screenshotBoard();
        expect(screenshotSpy).toHaveBeenCalled();
    });

    it('should upload an image', () => {
        const blob = new Blob(['test']);
        mockCommunicationService.uploadImage.and.returnValue(of(new HttpResponse<void>({ status: HTTP_STATUS_OK })));

        service.uploadImage(blob).subscribe((result) => {
            expect(result.status).toBe(HTTP_STATUS_OK);
        });

        expect(mockCommunicationService.uploadImage).toHaveBeenCalled();
    });

    it('should save game info when game has ID', () => {
        service.gameInfo = {
            _id: '123',
            name: '',
            visibility: false,
            description: '',
            board: [],
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            size: 'SMALL',
        };
        service['initializeConfig']();
        mockCommunicationService.updateGame.and.returnValue(of({ id: '123', logs: [], visibility: false }));

        service.saveGameInfo('New Name', 'New Desc').subscribe((response) => {
            expect(response.id).toBe('123');
        });

        expect(mockCommunicationService.updateGame).toHaveBeenCalled();
    });

    it('should save game info when game has no ID', () => {
        service.gameInfo = {
            _id: '',
            name: '',
            visibility: false,
            description: '',
            board: [],
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            size: 'SMALL',
        };
        service['initializeConfig']();
        mockCommunicationService.saveGame.and.returnValue(of({ id: '123', logs: [], visibility: false }));

        service.saveGameInfo('New Name', 'New Desc').subscribe((response) => {
            expect(response.id).toBe('123');
        });

        expect(mockCommunicationService.saveGame).toHaveBeenCalled();
    });

    it('should update tile item', () => {
        const coords: Coords = { x: 0, y: 0 };
        const item: ItemType = ItemType.ATTRIBUTE1;
        const updateTileItemSpy = spyOn(service['currentBoard'], 'updateTileItem');

        service.updateTileItem(coords, item);
        expect(updateTileItemSpy).toHaveBeenCalledWith(coords, item);
    });

    it('should update tile type', () => {
        const coords: Coords = { x: 0, y: 0 };
        const type: TileType = TileType.WALL;
        const updateTileTypeSpy = spyOn(service['currentBoard'], 'updateTileType');

        service.updateTileType(coords, type);
        expect(updateTileTypeSpy).toHaveBeenCalledWith(coords, type);
    });

    it('should remove avatar', () => {
        const coords: Coords = { x: 0, y: 0 };
        const AVATAR = 3;
        const removeTileAvatarSpy = spyOn(service['currentBoard'], 'removeTileAvatar');

        service.updateAvatar(coords, AVATAR);
        service.removeAvatar(coords);
        expect(removeTileAvatarSpy).toHaveBeenCalledWith(coords);
    });

    it('should update avatar', () => {
        const coords: Coords = { x: 0, y: 0 };
        const AVATAR = 3;
        const updateTileAvatarSpy = spyOn(service['currentBoard'], 'updateTileAvatar');

        service.updateAvatar(coords, AVATAR);
        expect(updateTileAvatarSpy).toHaveBeenCalledWith(coords, AVATAR);
    });

    it('should update highlighted', () => {
        const coords: Coords = { x: 0, y: 0 };
        const isHighlighted = true;
        const updateTileAvatarSpy = spyOn(service['currentBoard'], 'updateTileIsHighlighted');

        service.updateIsHighlighted(coords, isHighlighted);
        expect(updateTileAvatarSpy).toHaveBeenCalledWith(coords, isHighlighted);
    });

    it('should update path', () => {
        const coords: Coords = { x: 0, y: 0 };
        const isPath = true;
        const updateTileIsPathSpy = spyOn(service['currentBoard'], 'updateTileIsPath');

        service.updateIsPath(coords, isPath);
        expect(updateTileIsPathSpy).toHaveBeenCalledWith(coords, isPath);
    });

    it('should update isAction', () => {
        const coords: Coords = { x: 0, y: 0 };
        const isAction = true;
        const updateTileIsActionSpy = spyOn(service['currentBoard'], 'updateTileIsAction');

        service.updateIsAction(coords, isAction);
        expect(updateTileIsActionSpy).toHaveBeenCalledWith(coords, isAction);
    });

    it('should get tile observable', () => {
        const coords: Coords = { x: 0, y: 0 };
        const getObservableSpy = spyOn(service['currentBoard'], 'getObservable').and.returnValue(of({} as VisualBoardTile));

        const observable = service.getTileObservable(coords);
        expect(getObservableSpy).toHaveBeenCalledWith(coords);
        expect(observable).toBeInstanceOf(Observable);
    });

    it('should get tile type', () => {
        const coords: Coords = { x: 0, y: 0 };
        const getTileTypeSpy = spyOn(service['currentBoard'], 'getTileType').and.returnValue(TileType.WALL);

        const tileType = service.getTileType(coords);
        expect(getTileTypeSpy).toHaveBeenCalledWith(coords);
        expect(tileType).toBe(TileType.WALL);
    });

    it('should get tile item', () => {
        const coords: Coords = { x: 0, y: 0 };
        const getTileItemSpy = spyOn(service['currentBoard'], 'getTileItem').and.returnValue(ItemType.ATTRIBUTE1);

        const tileItem = service.getTileItem(coords);
        expect(getTileItemSpy).toHaveBeenCalledWith(coords);
        expect(tileItem).toBe(ItemType.ATTRIBUTE1);
    });

    it('should get isHighlighted', () => {
        const coords: Coords = { x: 0, y: 0 };
        const getIsHighlightedSpy = spyOn(service['currentBoard'], 'getTileIsHighlighted').and.returnValue(true);

        const isHighlighted = service.getIsHighlighted(coords);
        expect(getIsHighlightedSpy).toHaveBeenCalledWith(coords);
        expect(isHighlighted).toBe(true);
    });

    it('should get path', () => {
        const coords: Coords = { x: 0, y: 0 };
        const getIsPathSpy = spyOn(service['currentBoard'], 'getTileIsPath').and.returnValue(true);

        const isPath = service.getIsPath(coords);
        expect(getIsPathSpy).toHaveBeenCalledWith(coords);
        expect(isPath).toBe(true);
    });

    it('should get isAction', () => {
        const coords: Coords = { x: 0, y: 0 };
        const getIsActionSpy = spyOn(service['currentBoard'], 'getTileIsAction').and.returnValue(true);

        const isAction = service.getIsAction(coords);
        expect(getIsActionSpy).toHaveBeenCalledWith(coords);
        expect(isAction).toBe(true);
    });

    it('should initialize config', () => {
        service['initializeConfig']();
        expect(service['currentBoard']).toBeDefined();
        expect(service['sizeConfig']).toBeDefined();
        expect(service['itemStateService'].initialize).toHaveBeenCalledWith(service.maxPlayers, service.maxItems, service.gameMode);
    });

    it('should reset board', () => {
        const initialGameInfo: GameInfo = {
            _id: '123',
            name: 'Test Game',
            visibility: true,
            description: 'Test Description',
            board: [],
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            size: 'SMALL',
        };
        service['initialGameInfo'] = initialGameInfo;
        service.resetBoard();
        expect(service['gameInfo']).toEqual(initialGameInfo);
        expect(mockItemStateService.loadItems).toHaveBeenCalled();
    });

    it('should load game info', () => {
        const gameInfo: GameInfo = {
            _id: '123',
            name: 'Test Game',
            visibility: true,
            description: 'Test Description',
            board: [],
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            size: 'SMALL',
        };
        service.loadGameInfo(gameInfo);
        expect(mockItemStateService.loadItems).toHaveBeenCalled();
        expect(mockGenericObjectGeneratorService.cloneGameInfo).toHaveBeenCalledWith(gameInfo);
    });

    it('should load empty game info', () => {
        const size: BoardSizeKey = 'SMALL';
        const gameMode: GameMode = GameMode.NORMAL;
        mockGenericObjectGeneratorService.getGenericGameInfo.and.returnValue({
            _id: '',
            name: '',
            visibility: false,
            description: '',
            board: [[]],
            gameMode,
            modifDate: new Date(),
            size,
        });
        service.loadEmptyGameInfo(size, gameMode);
        expect(mockGenericObjectGeneratorService.getGenericGameInfo).toHaveBeenCalledWith(size, gameMode);
        expect(mockItemStateService.loadItems).toHaveBeenCalled();
    });

    it('should load board', () => {
        const size: BoardSizeKey = 'SMALL';
        const gameMode: GameMode = GameMode.NORMAL;
        const board: BoardTile[][] = [[]];
        mockGenericObjectGeneratorService.getGenericGameInfo.and.returnValue({
            _id: '',
            name: '',
            visibility: false,
            description: '',
            board: [[]],
            gameMode,
            modifDate: new Date(),
            size,
        });

        service.loadBoard(board, size, gameMode);

        expect(mockGenericObjectGeneratorService.getGenericGameInfo).toHaveBeenCalledWith(size, gameMode);
        expect(mockItemStateService.loadItems).toHaveBeenCalled();
        expect(service.gameInfo.board).toBe(board);
    });

    it('should get name', () => {
        expect(service.name).toBe('Test Game');
    });

    it('should get description', () => {
        expect(service.description).toBe('Test Description');
    });

    it('should get board', () => {
        service['currentBoard'] = new Board(TEST_BOARD_SIZE);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (service['currentBoard'] as any).initializeBoard(TEST_BOARD_SIZE);
        const board = Array.from({ length: TEST_BOARD_SIZE[0] }, () =>
            Array.from({ length: TEST_BOARD_SIZE[1] }, () => ({ type: TileType.WALL, item: ItemType.ATTRIBUTE1 })),
        );
        service['currentBoard'].loadBoard(board);
        expect(service.board).toEqual(board);
    });

    it('should get size', () => {
        service['currentBoard'] = new Board(TEST_BOARD_SIZE);
        expect(service.size).toEqual(TEST_BOARD_SIZE);
    });

    it('should get width', () => {
        service['currentBoard'] = new Board(TEST_BOARD_SIZE);
        expect(service.width).toBe(WIDTH_BOARD);
    });

    it('should get height', () => {
        service['currentBoard'] = new Board(TEST_BOARD_SIZE);
        expect(service.height).toBe(HEIGHT_BOARD);
    });

    it('should get game mode', () => {
        expect(service.gameMode).toBe(GameMode.NORMAL);
    });

    it('should move Avatar', () => {
        const startCoords: Coords = { x: 0, y: 0 };
        const endCoords: Coords = { x: 2, y: 3 };
        const updateTileAvatarSpy = spyOn(service['currentBoard'], 'updateTileAvatar');
        const removeTileAvatarSpy = spyOn(service['currentBoard'], 'removeTileAvatar');
        const getTileAvatarSpy = spyOn(service['currentBoard'], 'getTileAvatar').and.returnValue(1);

        service.moveAvatar(startCoords, endCoords, 1);
        expect(getTileAvatarSpy).toHaveBeenCalledWith(startCoords);
        expect(updateTileAvatarSpy).toHaveBeenCalledWith(endCoords, 1);
        expect(removeTileAvatarSpy).toHaveBeenCalledWith(startCoords);
    });
});
