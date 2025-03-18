import { BoardTile } from '@app-server/model/database/board-tile.schema';
import { ItemType } from '@common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { HelperService } from './helper.service';
import { ValidMove } from '@common/interfaces';

describe('HelperService', () => {
    let service: HelperService;
    const COORD_0_0 = '0-0';
    const COORD_0_1 = '0-1';
    const COORD_1_1 = '1-1';
    const COORD_2_1 = '2-1';
    const ARRAY_ELEMENT = 42;
    const SHUFFLE_TIME = 10;
    const ORIGINAL_ARRAY = [1, 2, 0, 2, 0];
    const DIFFERENT_ARRAY = 5;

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

    describe('toString', () => {
        it('should return the coordinates in a string', () => {
            expect(service.toString({x: 3, y: 4})).toBe('3-4');
        });
    });

    describe('isValidCoord', () => {
        it('should return true if the coords are valid', () => {
            expect(service.isValidCoord({x: 0, y: 0}, 'SMALL')).toBe(true);
        });

        it('should return false if the coords are not valid', () => {
            expect(service.isValidCoord({x: 40, y: 2}, 'MEDIUM')).toBe(false);
        });
    });

    describe('reconstructPath', () => {
        it('should reconstruct the correct path from end to start', () => {
            const validMoves: Record<string, ValidMove> = {
                [COORD_0_0]: { coords: { x: 0, y: 0 }, cost: 1, previous: { x: -1, y: -1 } },
                [COORD_0_1]: { coords: { x: 0, y: 1 }, cost: 1, previous: { x: 0, y: 0 } },
                [COORD_1_1]: { coords: { x: 1, y: 1 }, cost: 1, previous: { x: 0, y: 1 } },
                [COORD_2_1]: { coords: { x: 2, y: 1 }, cost: 1, previous: { x: 1, y: 1 } },
            };
    
            const end = { x: 2, y: 1 };
            const path = service.reconstructPath(end, validMoves);
    
            expect(path).toEqual([
                { x: 0, y: 0 },
                { x: 0, y: 1 },
                { x: 1, y: 1 },
                { x: 2, y: 1 },
            ]);
        });
    
        it('should return an empty array if no path exists', () => {
            const validMoves: Record<string, ValidMove> = {};
            const end = { x: 2, y: 1 };
    
            const path = service.reconstructPath(end, validMoves);
            expect(path).toEqual([]);
        });

        it('should stop reconstructing when previous is missing', () => {
            const validMoves: Record<string, ValidMove> = {
                [COORD_0_0]: { coords: { x: 0, y: 0 }, cost: 1 },
                [COORD_0_1]: { coords: { x: 0, y: 1 }, cost: 1, previous: { x: 0, y: 0 } },
                [COORD_1_1]: { coords: { x: 1, y: 1 }, cost: 1, previous: { x: 0, y: 1 } },
            };
    
            const end = { x: 1, y: 1 };
            const path = service.reconstructPath(end, validMoves);
    
            expect(path).toEqual([
                { x: 0, y: 0 },
                { x: 0, y: 1 },
                { x: 1, y: 1 },
            ]);
        });
    });

    describe('shuffleArray', () => {
        it('should return an array with the same elements in a different order', () => {
            const shuffledArray = service.shuffleArray([...ORIGINAL_ARRAY]);
    
            expect(shuffledArray).toHaveLength(ORIGINAL_ARRAY.length);
            expect(shuffledArray.sort()).toEqual(ORIGINAL_ARRAY.sort());
    
            let differentOrderCount = 0;
            for (let i = 0; i < SHUFFLE_TIME; i++) {
                if (service.shuffleArray([...ORIGINAL_ARRAY]).join('') !== ORIGINAL_ARRAY.join('')) {
                    differentOrderCount++;
                }
            }
            expect(differentOrderCount).toBeGreaterThan(DIFFERENT_ARRAY);
        });
    
        it('should return an empty array when given an empty array', () => {
            expect(service.shuffleArray([])).toEqual([]);
        });
    
        it('should return the same array when it has one element', () => {
            expect(service.shuffleArray([ARRAY_ELEMENT])).toEqual([ARRAY_ELEMENT]);
        });
    });
});