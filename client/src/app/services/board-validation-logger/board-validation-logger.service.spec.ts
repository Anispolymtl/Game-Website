import { TestBed } from '@angular/core/testing';
import { BoardValidationLoggerService } from './board-validation-logger.service';
import { ValidityChecker, GameSize, Log } from '@common/interfaces';
import { ItemType } from '@common/constants';

const GAME_WIDTH = 10;
const GAME_HEIGHT = 10;
const DEFAULT_GAME_SIZE = [GAME_WIDTH, GAME_HEIGHT] as const;
const MAX_ITEMS = 10;
const MAX_PLAYERS = 4;

describe('BoardValidationLoggerService', () => {
    let service: BoardValidationLoggerService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(BoardValidationLoggerService);
    });

    function createItemCount(): Record<ItemType, number> {
        return Object.values(ItemType).reduce((acc, key) => ({ ...acc, [key]: 0 }), {} as Record<ItemType, number>);
    }

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should log name errors', () => {
        const checker: ValidityChecker = {
            nameLength: 35,
            descriptionLength: 0,
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 0,
            totalItems: 0,
            terrainTilePercentage: 1,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: createItemCount(),
        };
        const sizeConfig: GameSize = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

        const logs: Log[] = service.log(checker, sizeConfig);
        expect(logs).toEqual(jasmine.arrayContaining([{ title: service.nameTitle, errors: [] }]));
    });

    it('should log description errors', () => {
        const checker: ValidityChecker = {
            nameLength: 0,
            descriptionLength: 5,
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 0,
            totalItems: 0,
            terrainTilePercentage: 1,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: createItemCount(),
        };
        const sizeConfig: GameSize = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

        const logs: Log[] = service.log(checker, sizeConfig);
        expect(logs).toEqual(jasmine.arrayContaining([{ title: service.descriptionTitle, errors: [] }]));
    });

    it('should log terrain percentage errors', () => {
        const checker: ValidityChecker = {
            nameLength: 0,
            descriptionLength: 0,
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 10,
            totalItems: 0,
            terrainTilePercentage: 0.4,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: createItemCount(),
        };
        const sizeConfig: GameSize = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

        const logs: Log[] = service.log(checker, sizeConfig);
        expect(logs).toEqual(jasmine.arrayContaining([{ title: service.terrainPercentTitle, errors: [] }]));
    });

    it('should log tile accessibility errors', () => {
        const checker: ValidityChecker = {
            nameLength: 0,
            descriptionLength: 0,
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 0,
            totalItems: 0,
            terrainTilePercentage: 1,
            areAllTilesAccessible: false,
            isItemOnStructure: false,
            itemCount: createItemCount(),
        };
        const sizeConfig: GameSize = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

        const logs: Log[] = service.log(checker, sizeConfig);
        expect(logs).toEqual(jasmine.arrayContaining([{ title: service.nonAccessibleTileTitle, errors: [] }]));
    });

    it('should log door placement errors', () => {
        const checker: ValidityChecker = {
            nameLength: 0,
            descriptionLength: 0,
            invalidDoors: [{ x: 1, y: 1 }],
            terrainTileCount: 0,
            totalTiles: 0,
            totalItems: 0,
            terrainTilePercentage: 1,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: createItemCount(),
        };
        const sizeConfig: GameSize = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

        const logs: Log[] = service.log(checker, sizeConfig);
        expect(logs).toEqual(
            jasmine.arrayContaining([
                {
                    title: service.doorPlacementTitle,
                    errors: ['x: 2, y: 9'],
                },
            ]),
        );
    });

    it('should log starting position errors', () => {
        const checker: ValidityChecker = {
            nameLength: 0,
            descriptionLength: 0,
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 0,
            totalItems: 0,
            terrainTilePercentage: 1,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: { ...createItemCount(), [ItemType.START]: 2 },
        };
        const sizeConfig: GameSize = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

        const logs: Log[] = service.log(checker, sizeConfig);
        expect(logs).toEqual(
            jasmine.arrayContaining([
                {
                    title: service.notEnoughStartingPos,
                    errors: ['You are missing 2 starting positions'],
                },
            ]),
        );
    });

    it('should log flag errors', () => {
        const checker: ValidityChecker = {
            nameLength: 0,
            descriptionLength: 0,
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 0,
            totalItems: 0,
            terrainTilePercentage: 1,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: { ...createItemCount(), [ItemType.FLAG]: 1 },
        };
        const sizeConfig: GameSize = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

        const logs: Log[] = service.log(checker, sizeConfig);
        expect(logs).toEqual(jasmine.arrayContaining([{ title: service.flagTitle, errors: [] }]));
    });

    it('should log total item errors', () => {
        const checker: ValidityChecker = {
            nameLength: 0,
            descriptionLength: 0,
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 0,
            totalItems: 15,
            terrainTilePercentage: 1,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: createItemCount(),
        };
        const sizeConfig: GameSize = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

        const logs: Log[] = service.log(checker, sizeConfig);
        expect(logs).toEqual(
            jasmine.arrayContaining([
                {
                    title: service.tooManyTotalItemsTitle,
                    errors: ['You must remove 5 items'],
                },
            ]),
        );
    });

});
