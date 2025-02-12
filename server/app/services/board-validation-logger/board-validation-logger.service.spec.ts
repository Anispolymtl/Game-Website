import { ItemType } from '@common/constants';
import { GameSize, Log, ValidityChecker } from '@common/interfaces';
import { Test, TestingModule } from '@nestjs/testing';
import { BoardValidationLoggerService } from './board-validation-logger.service';
import {
    descriptionTitle,
    doorPlacementTitle,
    flagTitle,
    itemOnStructureTitle,
    nameTakenTitle,
    nameTitle,
    nonAccessibleTileTitle,
    notEnoughStartingPos,
    terrainPercentTitle,
    tooManyItemsTitle,
    tooManyTotalItemsTitle
} from '@app-server/constants';

describe('BoardValidationLoggerService', () => {
	const GAME_WIDTH = 10;
	const GAME_HEIGHT = 10;
	const DEFAULT_GAME_SIZE = [GAME_WIDTH, GAME_HEIGHT] as const;
	const MAX_ITEMS = 10;
	const MAX_PLAYERS = 4;

	let service: BoardValidationLoggerService;
	let checker: ValidityChecker;

	let sizeConfig: GameSize;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [BoardValidationLoggerService],
		}).compile();

		service = module.get<BoardValidationLoggerService>(BoardValidationLoggerService);

		sizeConfig = { size: DEFAULT_GAME_SIZE, maxItems: MAX_ITEMS, maxPlayers: MAX_PLAYERS };

		checker = {
			nameLength: 0,
			descriptionLength: 0,
			isNameTaken: false,
			invalidDoors: [],
			terrainTileCount: 0,
			totalTiles: 0,
			totalItems: 0,
			terrainTilePercentage: 1,
			areAllTilesAccessible: true,
			isItemOnStructure: false,
			itemCount: createItemCount(),
		};
	});

	function createItemCount(): Record<ItemType, number> {
		return Object.values(ItemType).reduce((acc, key) => ({ ...acc, [key]: 0 }), {} as Record<ItemType, number>);
	}

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	it('should log name errors', () => {
		checker.nameLength = 35;

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(expect.arrayContaining([{ title: nameTitle, errors: [] }]));
	});

	it('should log description errors', () => {
		checker.descriptionLength = 5;

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(expect.arrayContaining([{ title: descriptionTitle, errors: [] }]));
	});

	it('should log terrain percentage errors', () => {
		checker.terrainTilePercentage = 0.4;

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(expect.arrayContaining([{ title: terrainPercentTitle, errors: [] }]));
	});

	it('should log tile accessibility errors', () => {
		checker.areAllTilesAccessible = false;

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(expect.arrayContaining([{ title: nonAccessibleTileTitle, errors: [] }]));
	});

	it('should log door placement errors', () => {
		checker.invalidDoors = ([{ x: 1, y: 1 }]);

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(
			expect.arrayContaining([
				{
					title: doorPlacementTitle,
					// Here, the X and Y arent the same as in the checker because the logger provides x y values starting
					// from 0 and also y values starting from the bottom and not the top of the board to be more user friendly
					errors: ['x: 2, y: 9'],
				},
			]),
		);
	});

	it('should log starting position errors', () => {
		checker.itemCount = { ...createItemCount(), [ItemType.START]: 2 };

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(
			expect.arrayContaining([
				{
					title: notEnoughStartingPos,
					errors: ['Il vous manque 2 positions de départ.'],
				},
			]),
		);
	});

	it('should log flag errors', () => {
		checker.itemCount = { ...createItemCount(), [ItemType.FLAG]: 1 };

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(expect.arrayContaining([{ title: flagTitle, errors: [] }]));
	});

	it('should log total item errors', () => {
		checker.totalItems = 15;

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(
			expect.arrayContaining([
				{
					title: tooManyTotalItemsTitle,
					errors: ['Vous devez retirer 5 items'],
				},
			]),
		);
	});

	it('should log non unique names', () => {
		checker.isNameTaken = true;

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(expect.arrayContaining([{ title: nameTakenTitle, errors: [] }]));
	});

	it('should log item on structures', () => {
		checker.isItemOnStructure = true;

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(expect.arrayContaining([{ title: itemOnStructureTitle, errors: [] }]));
	});

	it('should log if too many specific gameplay items', () => {
		checker.itemCount = { ...createItemCount(), [ItemType.ATTR1]: 4 };

		const logs: Log[] = service.log(checker, sizeConfig);

		expect(logs).toEqual(
			expect.arrayContaining([
				{
					title: tooManyItemsTitle,
					errors: [`4 ${ItemType[ItemType.ATTR1]}`],
				}
			])
		);
	});
});
