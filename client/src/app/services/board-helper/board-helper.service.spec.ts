import { TestBed } from '@angular/core/testing';

import { BoardService } from '@app/services/board-service/board.service';
import { ItemType, TileType } from '@common/constants';
import { Coords } from '@common/interfaces';
import { BoardHelperService } from './board-helper.service';

describe('BoardHelperService', () => {
    let service: BoardHelperService;
    let boardServiceMock: jasmine.SpyObj<BoardService>;

    let coords: Coords;

    beforeEach(() => {
        boardServiceMock = jasmine.createSpyObj('BoardService', ['getTileType', 'getTileItem']);
        TestBed.configureTestingModule({ providers: [{ provide: BoardService, useValue: boardServiceMock }] });
        service = TestBed.inject(BoardHelperService);

        coords = { x: 1, y: 1 };
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('isBoardEmpty', () => {
        it('should return false if the board is not empty', () => {
            const board = [
                [
                    { type: TileType.BASE, item: ItemType.NONE },
                    { type: TileType.WATER, item: ItemType.NONE },
                    { type: TileType.ICE, item: ItemType.ATTR1 },
                    { type: TileType.BASE, item: ItemType.NONE },
                    { type: TileType.DOOR, item: ItemType.NONE },
                    { type: TileType.BASE, item: ItemType.COND2 },
                    { type: TileType.WALL, item: ItemType.NONE },
                    { type: TileType.ICE, item: ItemType.FONC1 },
                    { type: TileType.BASE, item: ItemType.NONE },
                    { type: TileType.BASE, item: ItemType.NONE },
                ],
            ];
            expect(service.isBoardEmpty(board)).toBeFalse();
        });

        it('should return true if the board is empty', () => {
            const board = [[]];
            expect(service.isBoardEmpty(board)).toBeTrue();
        });
    });

    describe('isItemMoveValid', () => {
        it('should return true if we want to move the item on a terrain tile', () => {
            boardServiceMock.getTileType.and.returnValue(TileType.BASE);
            expect(service.isItemMoveValid(coords)).toBeTrue();
        });

        it('should return false if we want to move somewhere other than on a terrain tile', () => {
            boardServiceMock.getTileType.and.returnValue(TileType.DOOR);
            expect(service.isItemMoveValid(coords)).toBeFalse();
        });
    });

    describe('isToolAndTileDoor', () => {
        it('should return true if the tool passed to the method is a DOOR and the tile is a DOOR', () => {
            const tool = TileType.DOOR;
            spyOn(service, 'isTileDoor').and.returnValue(true);
            expect(service.isToolAndTileDoor(coords, tool)).toBeTrue();
        });

        it('should return false if the tool passed to the method is not DOOR and the tile is a DOOR', () => {
            const tool = TileType.BASE;
            spyOn(service, 'isTileDoor').and.returnValue(true);
            expect(service.isToolAndTileDoor(coords, tool)).toBeFalse();
        });

        it('should return false if the tool passed to the method is a DOOR and the tile is not a DOOR', () => {
            const tool = TileType.DOOR;
            spyOn(service, 'isTileDoor').and.returnValue(false);
            expect(service.isToolAndTileDoor(coords, tool)).toBeFalse();
        });
    });

    describe('isTileDoor', () => {
        it('should return true if the tile is a DOOR', () => {
            boardServiceMock.getTileType.and.returnValue(TileType.DOOR);
            expect(service.isTileDoor(coords)).toBeTrue();
        });

        it('should return true if the tile is an OPENED_DOOR', () => {
            boardServiceMock.getTileType.and.returnValue(TileType.OPENED_DOOR);
            expect(service.isTileDoor(coords)).toBeTrue();
        });

        it('should return false if the tile is not a DOOR or an OPENED_DOOR', () => {
            boardServiceMock.getTileType.and.returnValue(TileType.BASE);
            expect(service.isTileDoor(coords)).toBeFalse();
        });
    });

    describe('hasTileObject', () => {
        it('should return true if the tile has an item', () => {
            boardServiceMock.getTileItem.and.returnValue(ItemType.RAND);
            expect(service.hasTileObject(coords)).toBeTrue();
        });

        it('should return false if the tile has no item', () => {
            boardServiceMock.getTileItem.and.returnValue(ItemType.NONE);
            expect(service.hasTileObject(coords)).toBeFalse();
        });
    });
});
