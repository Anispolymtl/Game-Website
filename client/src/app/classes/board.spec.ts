// import { ItemType, TileType, ValidBoardSizes } from '@common/constants';
// import { BoardTile } from '@common/interfaces';
// import { firstValueFrom } from 'rxjs';
// import { Board } from './board';

// describe('Board', () => {
//     let board: Board;
//     const validSize = ValidBoardSizes.SMALL;

//     beforeEach(() => {
//         board = new Board(validSize);
//     });

//     describe('initialization', () => {
//         it('should create a board with valid size', () => {
//             expect(board.size).toEqual(validSize);
//             expect(board.width).toBe(validSize[0]);
//             expect(board.height).toBe(validSize[1]);
//         });

//         it('should initialize board with base tiles and no items', () => {
//             const boardState = board.board;
//             boardState.forEach((row) => {
//                 row.forEach((tile) => {
//                     expect(tile).toEqual({
//                         type: TileType.BASE,
//                         item: ItemType.NONE,
//                     });
//                 });
//             });
//         });
//     });

//     describe('board loading', () => {
//         it('should load a valid board configuration', () => {
//             const testBoard: BoardTile[][] = Array.from({ length: validSize[0] }, () =>
//                 Array.from({ length: validSize[1] }, () => ({
//                     type: TileType.WATER,
//                     item: ItemType.ATTR1,
//                 })),
//             );

//             const items = board.loadBoard(testBoard);

//             expect(items).toContain(ItemType.ATTR1);
//             expect(board.board).toEqual(testBoard);
//         });

//         it('should ignore loading invalid sized boards', () => {
//             const invalidBoard: BoardTile[][] = Array.from({ length: validSize[0] + 1 }, () =>
//                 Array.from({ length: validSize[1] + 1 }, () => ({
//                     type: TileType.BASE,
//                     item: ItemType.NONE,
//                 })),
//             );
//             const originalBoard = board.board;

//             const items = board.loadBoard(invalidBoard);

//             expect(items).toEqual([]);
//             expect(board.board).toEqual(originalBoard);
//         });

//         it('should handle malformed board data safely', () => {
//             const malformedBoard: BoardTile[][] = [[{ type: TileType.BASE, item: ItemType.NONE }], [{ type: TileType.BASE, item: ItemType.NONE }]];
//             const originalBoard = board.board;

//             const items = board.loadBoard(malformedBoard);

//             expect(items).toEqual([]);
//             expect(board.board).toEqual(originalBoard);
//         });
//     });

//     it('should throw error when initialized with an invalid board size', () => {
//         const INVALID_DIMENSION = 99;
//         spyOn(window, 'alert');
//         const invalidSize: [number, number] = [INVALID_DIMENSION, INVALID_DIMENSION];

//         expect(() => new Board(invalidSize)).toThrowError('Invalid board size');
//     });

//     describe('tile updates', () => {
//         const testCoords = { x: 0, y: 0 };

//         it('should update tile type', () => {
//             board.updateTileType(testCoords, TileType.DOOR);
//             expect(board.getTileType(testCoords)).toBe(TileType.DOOR);
//         });

//         it('should update tile item', () => {
//             board.updateTileItem(testCoords, ItemType.FLAG);
//             expect(board.getTileItem(testCoords)).toBe(ItemType.FLAG);
//         });

//         it('should emit updates through observable', async () => {
//             const observable = board.getObservable(testCoords);
//             const updatePromise = firstValueFrom(observable);

//             board.updateTileType(testCoords, TileType.ICE);
//             const updatedTile = await updatePromise;

//             expect(updatedTile.type).toBe(TileType.ICE);
//         });
//     });

//     describe('getters', () => {
//         const testCoords = { x: 0, y: 0 };

//         beforeEach(() => {
//             board.updateTileType(testCoords, TileType.BASE);
//             board.updateTileItem(testCoords, ItemType.COND1);
//         });

//         it('should get correct tile type', () => {
//             expect(board.getTileType(testCoords)).toBe(TileType.BASE);
//         });

//         it('should get correct tile item', () => {
//             expect(board.getTileItem(testCoords)).toBe(ItemType.COND1);
//         });

//         it('should get observable that emits current tile state', (done) => {
//             board.getObservable(testCoords).subscribe((tile) => {
//                 expect(tile).toEqual({
//                     type: TileType.BASE,
//                     item: ItemType.COND1,
//                 });
//                 done();
//             });
//         });
//     });
// });
