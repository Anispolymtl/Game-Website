import { TestBed } from '@angular/core/testing';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generator/generic-object-generator.service';
import { BoardSizeKey } from '@common/constants';
import { GameMode, ItemType } from '@common/enums';
import { GameInfo } from '@common/interfaces';

describe('GenericObjectGeneratorService', () => {
    let service: GenericObjectGeneratorService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [GenericObjectGeneratorService],
        });
        service = TestBed.inject(GenericObjectGeneratorService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getInitializedItemRecord', () => {
        it('should create a record with all ItemType values initialized', () => {
            const RANDOM_NUMBER = 42;
            const initFunc = () => RANDOM_NUMBER;

            const result = service.getInitializedItemRecord(initFunc);

            for (const itemType of Object.values(ItemType)) {
                if (typeof itemType === 'number') {
                    expect(result[itemType]).toBe(RANDOM_NUMBER);
                }
            }

            const numericItemTypes = Object.values(ItemType).filter((v) => typeof v === 'number').length;
            expect(Object.keys(result).length).toBe(numericItemTypes);
        });

        it('should call initialization function for each item type', () => {
            const initSpy = jasmine.createSpy('initFunc').and.returnValue('test');

            service.getInitializedItemRecord(initSpy);

            const numericItemTypes = Object.values(ItemType).filter((v) => typeof v === 'number').length;
            expect(initSpy).toHaveBeenCalledTimes(numericItemTypes);
        });
    });

    describe('getGenericGameInfo', () => {
        it('should return a correctly initialized GameInfo object', () => {
            const mockSizeKey: BoardSizeKey = 'SMALL';
            const mockGameMode = GameMode.NORMAL;

            const result = service.getGenericGameInfo(mockSizeKey, mockGameMode);

            expect(result).toEqual({
                name: '',
                gameMode: mockGameMode,
                description: '',
                modifDate: jasmine.any(Date),
                visibility: false,
                size: mockSizeKey,
                board: [[]],
            });
        });
    });

    describe('cloneGameInfo', () => {
        it('should create a deep copy of GameInfo object', () => {
            const MOCK_YEAR = 2023;
            const MOCK_MONTH = 5;
            const MOCK_DAY = 15;
            const originalDate = new Date(MOCK_YEAR, MOCK_MONTH, MOCK_DAY);
            const original: GameInfo = {
                name: 'Test Game',
                gameMode: GameMode.NORMAL,
                description: 'Test Description',
                modifDate: originalDate,
                visibility: true,
                size: 'SMALL',
                board: [[]],
            };

            const clone = service.cloneGameInfo(original);

            expect(clone).toEqual(original);
            expect(clone === original).toBeFalse();
            expect(clone.board === original.board).toBeFalse();
            expect(clone.modifDate.getTime()).toEqual(originalDate.getTime());
            expect(clone.modifDate === originalDate).toBeFalse();
        });
    });
});
