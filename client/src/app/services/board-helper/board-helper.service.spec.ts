import { TestBed } from '@angular/core/testing';
import { BoardService } from '@app/services/board/board.service';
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
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'isTileDoor').and.returnValue(true);
            expect(service.isToolAndTileDoor(coords, tool)).toBeTrue();
        });

        it('should return false if the tool passed to the method is not DOOR and the tile is a DOOR', () => {
            const tool = TileType.BASE;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'isTileDoor').and.returnValue(true);
            expect(service.isToolAndTileDoor(coords, tool)).toBeFalse();
        });

        it('should return false if the tool passed to the method is a DOOR and the tile is not a DOOR', () => {
            const tool = TileType.DOOR;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'isTileDoor').and.returnValue(false);
            expect(service.isToolAndTileDoor(coords, tool)).toBeFalse();
        });
    });

    describe('isTileDoor', () => {
        it('should return true if the tile is a DOOR', () => {
            boardServiceMock.getTileType.and.returnValue(TileType.DOOR);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'isTileDoor').and.callThrough();
            expect(service['isTileDoor'](coords)).toBeTrue();
        });

        it('should return true if the tile is an OPENED_DOOR', () => {
            boardServiceMock.getTileType.and.returnValue(TileType.OPENED_DOOR);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'isTileDoor').and.callThrough();
            expect(service['isTileDoor'](coords)).toBeTrue();
        });

        it('should return false if the tile is not a DOOR or an OPENED_DOOR', () => {
            boardServiceMock.getTileType.and.returnValue(TileType.BASE);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'isTileDoor').and.callThrough();
            expect(service['isTileDoor'](coords)).toBeFalse();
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
