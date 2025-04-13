import { ValidBoardSizes } from '@common/constants';
import { ItemType, TileType } from '@common/enums';
import { BoardTile, Coords } from '@common/interfaces';
import { Board } from './board';

describe('Board', () => {
    let board: Board;
    const validSize = ValidBoardSizes.SMALL;

    const INVALID_DIMENSION = 99;
    const TEST_AVATAR_ID = 5;
    const ORIGIN_COORDS: Coords = { x: 0, y: 0 };
    const OUT_OF_BOUNDS_COORDS: Coords = { x: 999, y: 999 };

    const EMISSION_INITIAL = 1;
    const EMISSION_AFTER_TYPE_UPDATE = 2;
    const EMISSION_AFTER_ITEM_UPDATE = 3;

    beforeEach(() => {
        board = new Board(validSize);
    });

    describe('initialization', () => {
        it('should create a board with valid size', () => {
            expect(board.size).toEqual(validSize);
            expect(board.width).toBe(validSize[0]);
            expect(board.height).toBe(validSize[1]);
        });

        it('should initialize board with base tiles and no items', () => {
            const boardState = board.board;
            boardState.forEach((row) => {
                row.forEach((tile) => {
                    expect(tile).toEqual({
                        type: TileType.BASE,
                        item: ItemType.NONE,
                    });
                });
            });
        });
    });

    describe('board loading', () => {
        it('should load a valid board configuration', () => {
            const testBoard: BoardTile[][] = Array.from({ length: validSize[1] }, () =>
                Array.from({ length: validSize[0] }, () => ({
                    type: TileType.WATER,
                    item: ItemType.ATTRIBUTE1,
                })),
            );

            const items = board.loadBoard(testBoard);

            expect(items).toContain(ItemType.ATTRIBUTE1);
            expect(board.board).toEqual(testBoard);
        });

        it('should ignore loading invalid sized boards', () => {
            const invalidBoard: BoardTile[][] = Array.from({ length: validSize[1] + 1 }, () =>
                Array.from({ length: validSize[0] + 1 }, () => ({
                    type: TileType.BASE,
                    item: ItemType.NONE,
                })),
            );
            const originalBoard = board.board;

            const items = board.loadBoard(invalidBoard);

            expect(items).toEqual([]);
            expect(board.board).toEqual(originalBoard);
        });

        it('should handle malformed board data safely', () => {
            const malformedBoard: BoardTile[][] = [[{ type: TileType.BASE, item: ItemType.NONE }], [{ type: TileType.BASE, item: ItemType.NONE }]];
            const originalBoard = board.board;

            const items = board.loadBoard(malformedBoard);

            expect(items).toEqual([]);
            expect(board.board).toEqual(originalBoard);
        });
    });

    it('should throw error when initialized with an invalid board size', () => {
        spyOn(window, 'alert');
        const invalidSize: [number, number] = [INVALID_DIMENSION, INVALID_DIMENSION];

        expect(() => new Board(invalidSize)).toThrowError('Invalid board size');
    });

    describe('tile updates', () => {
        beforeEach(() => {
            board.updateTileType(ORIGIN_COORDS, TileType.BASE);
            board.updateTileItem(ORIGIN_COORDS, ItemType.NONE);
        });

        it('should update tile type', () => {
            board.updateTileType(ORIGIN_COORDS, TileType.DOOR);
            expect(board.getTileType(ORIGIN_COORDS)).toBe(TileType.DOOR);
        });

        it('should update tile item', () => {
            board.updateTileItem(ORIGIN_COORDS, ItemType.FLAG);
            expect(board.getTileItem(ORIGIN_COORDS)).toBe(ItemType.FLAG);
        });

        it('should update tile avatar', () => {
            board.updateTileAvatar(ORIGIN_COORDS, TEST_AVATAR_ID);
            expect(board.getTileAvatar(ORIGIN_COORDS)).toBe(TEST_AVATAR_ID);
        });

        it('should remove tile avatar', () => {
            board.updateTileAvatar(ORIGIN_COORDS, TEST_AVATAR_ID);
            expect(board.getTileAvatar(ORIGIN_COORDS)).toBe(TEST_AVATAR_ID);

            board.removeTileAvatar(ORIGIN_COORDS);
            expect(board.getTileAvatar(ORIGIN_COORDS)).toBeUndefined();
        });

        it('should update tile isHighlighted', () => {
            board.updateTileIsHighlighted(ORIGIN_COORDS, true);
            expect(board.getTileIsHighlighted(ORIGIN_COORDS)).toBeTrue();

            board.updateTileIsHighlighted(ORIGIN_COORDS, false);
            expect(board.getTileIsHighlighted(ORIGIN_COORDS)).toBeFalse();
        });

        it('should update tile isPath', () => {
            board.updateTileIsPath(ORIGIN_COORDS, true);
            expect(board.getTileIsPath(ORIGIN_COORDS)).toBeTrue();

            board.updateTileIsPath(ORIGIN_COORDS, false);
            expect(board.getTileIsPath(ORIGIN_COORDS)).toBeFalse();
        });

        it('should update tile isAction', () => {
            board.updateTileIsAction(ORIGIN_COORDS, true);
            expect(board.getTileIsAction(ORIGIN_COORDS)).toBeTrue();

            board.updateTileIsAction(ORIGIN_COORDS, false);
            expect(board.getTileIsAction(ORIGIN_COORDS)).toBeFalse();
        });
    });

    describe('getters', () => {
        beforeEach(() => {
            board.updateTileType(ORIGIN_COORDS, TileType.BASE);
            board.updateTileItem(ORIGIN_COORDS, ItemType.CONDITION1);
            board.updateTileAvatar(ORIGIN_COORDS, TEST_AVATAR_ID);
            board.updateTileIsHighlighted(ORIGIN_COORDS, true);
            board.updateTileIsPath(ORIGIN_COORDS, true);
            board.updateTileIsAction(ORIGIN_COORDS, true);
        });

        it('should get correct tile type', () => {
            expect(board.getTileType(ORIGIN_COORDS)).toBe(TileType.BASE);
        });

        it('should get correct tile item', () => {
            expect(board.getTileItem(ORIGIN_COORDS)).toBe(ItemType.CONDITION1);
        });

        it('should get correct tile avatar', () => {
            expect(board.getTileAvatar(ORIGIN_COORDS)).toBe(TEST_AVATAR_ID);
        });

        it('should get correct isHighlighted value', () => {
            expect(board.getTileIsHighlighted(ORIGIN_COORDS)).toBeTrue();
        });

        it('should get correct isPath value', () => {
            expect(board.getTileIsPath(ORIGIN_COORDS)).toBeTrue();
        });

        it('should get correct isAction value', () => {
            expect(board.getTileIsAction(ORIGIN_COORDS)).toBeTrue();
        });

        it('should throw error for out of bounds coordinates', () => {
            expect(() => board.getTileType(OUT_OF_BOUNDS_COORDS)).toThrow();
        });

        it('should get observable that emits current tile state', (done) => {
            board.getObservable(ORIGIN_COORDS).subscribe((tile) => {
                expect(tile).toEqual({
                    boardTile: { type: TileType.BASE, item: ItemType.CONDITION1 },
                    isAction: true,
                    isPath: true,
                    isHighlighted: true,
                    avatar: TEST_AVATAR_ID,
                    isPopup: false,
                });
                done();
            });
        });
    });

    describe('observable updates', () => {
        it('should emit updated values when tiles are modified', (done) => {
            let emissionCount = 0;

            board.updateTileType(ORIGIN_COORDS, TileType.BASE);
            board.updateTileItem(ORIGIN_COORDS, ItemType.NONE);
            board.updateTileIsHighlighted(ORIGIN_COORDS, false);
            board.updateTileIsPath(ORIGIN_COORDS, false);
            board.updateTileIsAction(ORIGIN_COORDS, false);

            board.getObservable(ORIGIN_COORDS).subscribe((tile) => {
                emissionCount++;

                if (emissionCount === EMISSION_INITIAL) {
                    expect(tile).toEqual({
                        boardTile: { type: TileType.BASE, item: ItemType.NONE },
                        isAction: false,
                        isPath: false,
                        isHighlighted: false,
                        isPopup: false,
                    });

                    board.updateTileType(ORIGIN_COORDS, TileType.WATER);
                } else if (emissionCount === EMISSION_AFTER_TYPE_UPDATE) {
                    expect(tile).toEqual({
                        boardTile: { type: TileType.WATER, item: ItemType.NONE },
                        isAction: false,
                        isPath: false,
                        isHighlighted: false,
                        isPopup: false,
                    });

                    board.updateTileItem(ORIGIN_COORDS, ItemType.FLAG);
                } else if (emissionCount === EMISSION_AFTER_ITEM_UPDATE) {
                    expect(tile).toEqual({
                        boardTile: { type: TileType.WATER, item: ItemType.FLAG },
                        isAction: false,
                        isPath: false,
                        isHighlighted: false,
                        isPopup: false,
                    });
                    done();
                }
            });
        });
    });
});
