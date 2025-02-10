import { TestBed } from '@angular/core/testing';

import { BoardHelperService } from './board-helper.service';
import { BoardService } from '../board-service/board.service';
import { ItemType, TileType } from '@common/constants';

describe('BoardHelperService', () => {
    let service: BoardHelperService;
    let boardServiceMock: jasmine.SpyObj<BoardService>

    beforeEach(() => {
        boardServiceMock = jasmine.createSpyObj('BoardService', ['getTileType'])
        TestBed.configureTestingModule({
            providers: [
                {provide: BoardService, useValue: boardServiceMock}, 
            ]
        });
        service = TestBed.inject(BoardHelperService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
    describe('isBoardEmpty', () => {
        it('should return false is the board is not empty', () => {
            const board = [
                [
                    { type: TileType.BASE, item: ItemType.NONE }, { type: TileType.WATER, item: ItemType.NONE }, { type: TileType.ICE, item: ItemType.ATTR1 }, { type: TileType.BASE, item: ItemType.NONE }, { type: TileType.DOOR, item: ItemType.NONE },
                    { type: TileType.BASE, item: ItemType.COND2 }, { type: TileType.WALL, item: ItemType.NONE }, { type: TileType.ICE, item: ItemType.FONC1 }, { type: TileType.BASE, item: ItemType.NONE }, { type: TileType.BASE, item: ItemType.NONE }
                ],
            ];
            expect(service.isBoardEmpty(board)).toBeFalse();
        });
        it('should return true is the board is empty', () => {
            const board = [[]];
            expect(service.isBoardEmpty(board)).toBeTrue();
        });
    });
});
