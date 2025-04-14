import { TestBed } from '@angular/core/testing';

import { BoardHelperService } from '@app/services/board-helper/board-helper.service';
import { BoardService } from '@app/services/board/board.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { TERRAIN_TILES } from '@common/constants';
import { ItemType, TileType } from '@common/enums';
import { Coords } from '@common/interfaces';
import { ItemService } from './item.service';

describe('ItemService', () => {
    let service: ItemService;

    let mockHelperService: jasmine.SpyObj<BoardHelperService>;
    let mockBoardService: jasmine.SpyObj<BoardService>;
    let mockItemStateService: jasmine.SpyObj<ItemStateService>;

    beforeEach(() => {
        mockHelperService = jasmine.createSpyObj('BoardHelperService', ['isItemMoveValid']);
        mockBoardService = jasmine.createSpyObj('BoardService', ['getTileType', 'getTileItem', 'updateTileItem']);
        mockItemStateService = jasmine.createSpyObj('ItemStateService', ['isItemAtCap', 'updateItemsState']);

        TestBed.configureTestingModule({
            providers: [
                ItemService,
                { provide: BoardHelperService, useValue: mockHelperService },
                { provide: BoardService, useValue: mockBoardService },
                { provide: ItemStateService, useValue: mockItemStateService },
            ],
        });

        service = TestBed.inject(ItemService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('updateTileItem', () => {
        it('should update item state and board if conditions are met', () => {
            const coords: Coords = { x: 1, y: 1 };
            const item = ItemType.RANDOM;

            mockItemStateService.isItemAtCap.and.returnValue(false);
            mockBoardService.getTileType.and.returnValue(TERRAIN_TILES[0]);
            mockBoardService.getTileItem.and.returnValue(ItemType.NONE);

            service.updateTileItem(coords, item);

            expect(mockItemStateService.isItemAtCap).toHaveBeenCalledWith(item);
            expect(mockBoardService.getTileType).toHaveBeenCalledWith(coords);
            expect(mockBoardService.getTileItem).toHaveBeenCalledWith(coords);
            expect(mockItemStateService.updateItemsState).toHaveBeenCalledWith(ItemType.NONE, item);
            expect(mockBoardService.updateTileItem).toHaveBeenCalledWith(coords, item);
        });

        it('should not update if item is at cap', () => {
            const coords: Coords = { x: 1, y: 1 };
            const item = ItemType.RANDOM;

            mockItemStateService.isItemAtCap.and.returnValue(true);

            service.updateTileItem(coords, item);

            expect(mockItemStateService.updateItemsState).not.toHaveBeenCalled();
            expect(mockBoardService.updateTileItem).not.toHaveBeenCalled();
        });

        it('should not update if tile is not a terrain tile', () => {
            const coords: Coords = { x: 1, y: 1 };
            const item = ItemType.RANDOM;

            mockItemStateService.isItemAtCap.and.returnValue(false);
            mockBoardService.getTileType.and.returnValue(TileType.WALL);

            service.updateTileItem(coords, item);

            expect(mockItemStateService.updateItemsState).not.toHaveBeenCalled();
            expect(mockBoardService.updateTileItem).not.toHaveBeenCalled();
        });
    });

    describe('moveItem', () => {
        it('should move an item if move is valid', () => {
            const initCoords: Coords = { x: 1, y: 1 };
            const finalCoords: Coords = { x: 2, y: 2 };
            const item = ItemType.RANDOM;

            mockBoardService.getTileType.and.returnValue(TERRAIN_TILES[0]);
            mockItemStateService.isItemAtCap.and.returnValue(false);
            mockBoardService.getTileItem.and.returnValue(item);
            mockHelperService.isItemMoveValid.and.returnValue(true);

            service.moveItem(initCoords, finalCoords);

            expect(mockBoardService.getTileItem).toHaveBeenCalledWith(initCoords);
            expect(mockHelperService.isItemMoveValid).toHaveBeenCalledWith(finalCoords);
            expect(mockBoardService.updateTileItem).toHaveBeenCalledTimes(2);
            expect(mockBoardService.updateTileItem).toHaveBeenCalledWith(initCoords, ItemType.NONE);
            expect(mockBoardService.updateTileItem).toHaveBeenCalledWith(finalCoords, item);
        });

        it('should not move item if move is invalid', () => {
            const initCoords: Coords = { x: 1, y: 1 };
            const finalCoords: Coords = { x: 2, y: 2 };

            mockHelperService.isItemMoveValid.and.returnValue(false);

            service.moveItem(initCoords, finalCoords);

            expect(mockBoardService.updateTileItem).not.toHaveBeenCalled();
        });
    });
});
