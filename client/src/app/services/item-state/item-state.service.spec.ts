import { TestBed } from '@angular/core/testing';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generator/generic-object-generator.service';
import { GAMEPLAY_ITEMS } from '@common/constants';
import { GameMode, ItemType } from '@common/enums';
import { ItemStateService } from './item-state.service';

describe('ItemStateService', () => {
    let service: ItemStateService;
    let mockGenericObjectGeneratorService: jasmine.SpyObj<GenericObjectGeneratorService>;

    const MAX_PLAYERS = 4;
    const MAX_ITEMS = 4;

    beforeEach(() => {
        mockGenericObjectGeneratorService = jasmine.createSpyObj('GenericObjectGeneratorService', ['getInitializedItemRecord']);

        mockGenericObjectGeneratorService.getInitializedItemRecord.and.callFake(<T>(initializeFunc: () => T) => {
            const newRecord = {} as Record<ItemType, T>;
            for (const itemType of Object.values(ItemType)) {
                if (typeof itemType === 'number') {
                    newRecord[itemType as ItemType] = initializeFunc();
                }
            }
            return newRecord;
        });

        TestBed.configureTestingModule({
            providers: [ItemStateService, { provide: GenericObjectGeneratorService, useValue: mockGenericObjectGeneratorService }],
        });

        service = TestBed.inject(ItemStateService);

        service.initialize(MAX_PLAYERS, MAX_ITEMS, GameMode.NORMAL);
    });

    it('should be created', () => {
        const EXPECTED_ITEM_RECORDS_TO_INITIALIZE = 3;

        expect(service).toBeTruthy();
        expect(mockGenericObjectGeneratorService.getInitializedItemRecord).toHaveBeenCalledTimes(EXPECTED_ITEM_RECORDS_TO_INITIALIZE);
    });

    describe('initialize', () => {
        it('should initialize correctly', () => {
            expect(service['_maxPlayers']).toBe(MAX_PLAYERS);
            expect(service['_maxItems']).toBe(MAX_ITEMS);
            expect(service['_gameMode']).toBe(GameMode.NORMAL);

            expect(service['_itemsRequired'][ItemType.RANDOM]).toBe(MAX_ITEMS);
            expect(service['_itemsRequired'][ItemType.START]).toBe(MAX_PLAYERS);
            expect(service['_itemsRequired'][ItemType.FLAG]).toBe(0);

            expect(service['_itemCount']).toBeDefined();
            expect(service['_totalItemCount']).toBe(0);

            service.getItemCountObservable(ItemType.START)?.subscribe((value) => {
                expect(value).toBe(MAX_PLAYERS);
            });

            service.getItemCountObservable(ItemType.RANDOM)?.subscribe((value) => {
                expect(value).toBe(MAX_ITEMS);
            });
        });

        it('should require flag if gameMode is CTF', () => {
            service.initialize(MAX_PLAYERS, MAX_ITEMS, GameMode.CTF);

            expect(service['_itemsRequired'][ItemType.FLAG]).toBe(1);
        });
    });

    describe('loadItems', () => {
        it('should load items correctly', () => {
            service.loadItems([ItemType.RANDOM, ItemType.START, ItemType.ATTRIBUTE1]);

            expect(service['_itemCount'][ItemType.RANDOM]).toBe(1);
            expect(service['_itemCount'][ItemType.START]).toBe(1);
            expect(service['_itemCount'][ItemType.ATTRIBUTE1]).toBe(1);

            expect(service.isItemAtCap(ItemType.RANDOM)).toBeFalse();
            expect(service.isItemAtCap(ItemType.START)).toBeFalse();
            expect(service.isItemAtCap(ItemType.ATTRIBUTE1)).toBeTrue();
        });
        it('should handle loading no items', () => {
            service.loadItems([]);

            expect(service['_itemCount'][ItemType.RANDOM]).toBe(0);
            expect(service['_itemCount'][ItemType.START]).toBe(0);
            expect(service['_itemCount'][ItemType.ATTRIBUTE1]).toBe(0);
        });
        it('should correctly indicate when an item has reached its cap after loading', () => {
            service.loadItems([ItemType.RANDOM, ItemType.START]);

            expect(service.isItemAtCap(ItemType.RANDOM)).toBeFalse();
            expect(service.isItemAtCap(ItemType.START)).toBeFalse();

            service.loadItems([ItemType.RANDOM, ItemType.RANDOM, ItemType.RANDOM, ItemType.RANDOM]);

            expect(service.isItemAtCap(ItemType.RANDOM)).toBeTrue();
        });
    });

    describe('updateItemState', () => {
        it('should decrease removed item at coord and increase replacing item', () => {
            service.loadItems([ItemType.RANDOM, ItemType.START]);

            expect(service['_itemCount'][ItemType.RANDOM]).toBe(1);
            expect(service['_itemCount'][ItemType.START]).toBe(1);

            service.updateItemsState(ItemType.RANDOM, ItemType.START);

            expect(service['_itemCount'][ItemType.RANDOM]).toBe(0);
            expect(service['_itemCount'][ItemType.START]).toBe(2);
        });

        it('should update stackable item view', () => {
            service.loadItems([ItemType.START]);
            service.updateItemsState(ItemType.NONE, ItemType.START);

            service.getItemCountObservable(ItemType.START)?.subscribe((count) => {
                expect(count).toBe(MAX_ITEMS - service['_itemCount'][ItemType.START]);
            });
        });

        it('should uncap items correctly if reducing from max total gameplay items', () => {
            service.loadItems([ItemType.ATTRIBUTE1, ItemType.RANDOM, ItemType.RANDOM, ItemType.RANDOM]);

            service.updateItemsState(ItemType.RANDOM, ItemType.NONE);

            for (const item of GAMEPLAY_ITEMS) {
                if (item !== ItemType.ATTRIBUTE1) {
                    expect(service.isItemAtCap(item)).toBeFalse();
                } else {
                    expect(service.isItemAtCap(item)).toBeTrue();
                }
            }
        });

        it('should reset item state when reloadItemsInfo is called directly', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'reloadItemsInfo');
            service.loadItems();
            expect(service['reloadItemsInfo']).toHaveBeenCalled();
        });
    });

    describe('getItemObservable', () => {
        it('should notify when cap is reached', () => {
            service.getItemObservable(ItemType.ATTRIBUTE1).subscribe((isCap) => {
                expect(isCap).toBe(service.isItemAtCap(ItemType.ATTRIBUTE1));
            });

            service.loadItems([ItemType.ATTRIBUTE1]);
            service.updateItemsState(ItemType.ATTRIBUTE1, ItemType.NONE);
        });
    });
});
