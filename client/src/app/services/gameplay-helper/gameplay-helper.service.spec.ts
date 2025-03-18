import { TestBed } from '@angular/core/testing';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
import { Coords, ValidMove } from '@common/interfaces';

describe('GameplayHelperService', () => {
    let service: GameplayHelperService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(GameplayHelperService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getValidMovesArray', () => {
        it('should extract coords from ValidMove record', () => {
            const mockValidMoves: Record<string, ValidMove> = {
                mockMove1: { coords: { x: 0, y: 1 }, cost: 2 },
                mockMove2: { coords: { x: 1, y: 2 }, cost: 1 },
                mockMove3: { coords: { x: 2, y: 3 }, cost: 3 },
            };

            const result = service.getValidMovesArray(mockValidMoves);

            expect(result).toEqual([
                { x: 0, y: 1 },
                { x: 1, y: 2 },
                { x: 2, y: 3 },
            ]);
        });

        it('should return empty array for empty input', () => {
            const mockEmptyValidMoves: Record<string, ValidMove> = {};

            const result = service.getValidMovesArray(mockEmptyValidMoves);

            expect(result).toEqual([]);
        });

        it('should handle multiple moves with the same coordinates', () => {
            const validMoves: Record<string, ValidMove> = {
                mockMove1: { coords: { x: 0, y: 1 }, cost: 2 },
                mockMove2: { coords: { x: 0, y: 1 }, cost: 1 },
            };

            const result = service.getValidMovesArray(validMoves);

            expect(result).toEqual([
                { x: 0, y: 1 },
                { x: 0, y: 1 },
            ]);
        });
    });

    describe('toString', () => {
        it('should convert coordinates to string format', () => {
            const mockCoords: Coords = { x: 3, y: 7 };

            const result = service.toString(mockCoords);

            expect(result).toBe('3-7');
        });

        it('should handle zero coordinates', () => {
            const mockCoords: Coords = { x: 0, y: 0 };

            const result = service.toString(mockCoords);

            expect(result).toBe('0-0');
        });

        it('should handle negative coordinates', () => {
            const mockCoords: Coords = { x: -1, y: -5 };

            const result = service.toString(mockCoords);

            expect(result).toBe('-1--5');
        });
    });

    it('should evaluate correctly if two coordinates are equal', () => {
        const A: Coords = { x: 1, y: 1 };
        const B: Coords = { x: 1, y: 1 };
        expect(service.isEqual(A, B)).toBeTrue();
        const C: Coords = { x: 5, y: 3 };
        expect(service.isEqual(C, B)).toBeFalse();
    });
});
