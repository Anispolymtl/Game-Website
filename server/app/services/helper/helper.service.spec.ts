import { BoardTile } from '@app-server/model/database/board-tile.schema';
import { ItemType } from '@common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { HelperService } from './helper.service';

describe('HelperService', () => {
    let service: HelperService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [HelperService],
        }).compile();

        service = module.get<HelperService>(HelperService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('isBoardEmpty', () => {
        it('should return true for an empty board', () => {
            const board: BoardTile[][] = [[]];
            expect(service.isBoardEmpty(board)).toBe(true);
        });

        it('should return false for a non-empty board', () => {
            const board: BoardTile[][] = [[{ type: 0, item: 0 }]];
            expect(service.isBoardEmpty(board)).toBe(false);
        });
    });

    describe('getInitializedItemRecord', () => {
        it('should return an object with ItemType keys and initialized values', () => {
            const initializeFunc = jest.fn().mockReturnValue(0);
            const result = service.getInitializedItemRecord(initializeFunc);

            let callCount = 0;

            Object.values(ItemType).forEach((itemType) => {
                if (typeof itemType === 'number') {
                    expect(result[itemType]).toBe(0);
                    callCount++;
                }
            });

            expect(initializeFunc).toHaveBeenCalledTimes(callCount);
        });
    });
});
