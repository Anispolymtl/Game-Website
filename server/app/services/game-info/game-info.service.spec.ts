import { GameInfoSchema, gameInfoSchema } from '@app-server/model/database/game-info.schema';
import { BoardValidationLoggerService } from '@app-server/services/board-validation-logger/board-validation-logger.service';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { PreviewImageService } from '@app-server/services/preview-image/preview-image.service';
import { ItemType } from '@common/constants';
import { MongooseModule } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connect, Connection } from 'mongoose';

import * as fs from 'fs';
import * as path from 'path';

const PUBLIC_FOLDER = path.join(__dirname, 'test-public');
if (!fs.existsSync(PUBLIC_FOLDER)) {
    fs.mkdirSync(PUBLIC_FOLDER);
}
const mockHelperService = {
    isBoardEmpty: jest.fn().mockReturnValue(false),
    getInitializedItemRecord: jest.fn().mockImplementation(() => ({
        [ItemType.NONE]: 0, [ItemType.FLAG]: 0, [ItemType.START]: 0, [ItemType.RAND]: 0,
    })),
};

const mockPreviewService = {
    deleteImage: jest.fn((id: string) => {
        const imagePath = path.join(PUBLIC_FOLDER, `${id}.png`);
        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }
    }),
};

// function createBoardNormal() {
//     const board = [];
//     const cols = 10;
//     const rows = 10;
//     board.push([
//         { type: TileType.BASE, item: ItemType.NONE }, { type: TileType.BASE, item: ItemType.NONE },
//         { type: TileType.BASE, item: ItemType.RAND }, { type: TileType.BASE, item: ItemType.START },
//         { type: TileType.BASE, item: ItemType.RAND }, { type: TileType.BASE, item: ItemType.START },
//         { type: TileType.BASE, item: ItemType.NONE }, { type: TileType.BASE, item: ItemType.NONE },
//         { type: TileType.BASE, item: ItemType.NONE }, { type: TileType.BASE, item: ItemType.NONE },
//     ]);
//     for (let i = 1; i < cols; i++) {
//         const row = [];
//         for (let j = 0; j < rows; j++) {
//             row.push({ type: TileType.BASE, item: ItemType.NONE });
//         }
//         board.push(row);
//     }

//     return board;
// }

describe('GameInfoService (MongoDB in-memory)', () => {
    let service: GameInfoService;
    let mongod: MongoMemoryServer;
    let mongoConnection: Connection;
    // let gameInfoModel: Model<GameInfoSchema>;
    let testingModule: TestingModule;
    let uri: string;
    // const boardNormal = createBoardNormal();

    beforeAll(async () => {
        mongod = await MongoMemoryServer.create();
        uri = mongod.getUri();
        mongoConnection = (await connect(uri)).connection;
        testingModule = await Test.createTestingModule({
            imports: [
                MongooseModule.forRoot(uri),
                MongooseModule.forFeature([{ name: GameInfoSchema.name, schema: gameInfoSchema }]),
            ],
            providers: [
                GameInfoService,
                BoardValidationLoggerService,
                BoardValidationService,
                { provide: HelperService, useValue: mockHelperService },
                { provide: PreviewImageService, useValue: mockPreviewService },
            ],
        }).compile();
        service = testingModule.get<GameInfoService>(GameInfoService);
        // gameInfoModel = testingModule.get<Model<GameInfoSchema>>(getModelToken(GameInfoSchema.name));
    });

    afterAll(async () => {
        await testingModule.close();
        await mongoConnection.dropDatabase();
        await mongoConnection.close();
        await mongod.stop();

        if (fs.existsSync(PUBLIC_FOLDER)) {
            fs.rmSync(PUBLIC_FOLDER, { recursive: true, force: true });
        }
        jest.clearAllTimers();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    // it('should throw an error if isNameTaken fails', async () => {
    //     jest.spyOn(gameInfoModel, 'findOne').mockReturnValueOnce({
    //         exec: async () => Promise.reject(new Error('Database error')),
    //     } as unknown as Query<GameInfoSchema | null, GameInfoSchema>);
    //     await expect(service.isNameTaken('test-name')).rejects.toThrow(
    //         'Impossible de trouver le nom: Database error'
    //     );
    // });

    // it('should throw an error if addGameInfo fails', async () => {
    //     jest.spyOn(service, 'isNameTaken').mockRejectedValueOnce(new Error('Database error'));
    //     await expect(service.addGameInfo({ name: 'test', board: [] } as GameInfoDto)).rejects.toThrow(
    //         'Impossible de trouver le jeux: Database error'
    //     );
    // });

    // it('should throw an error if updateGameInfo fails', async () => {
    //     jest.spyOn(service, 'isNameTaken').mockRejectedValueOnce(new Error('Database error'));
    //     await expect(service.updateGameInfo({ _id: 'fake-id', name: 'test' } as GameInfoDto)).rejects.toThrow(
    //         'Impossible de sauvegarder le jeux: Database error'
    //     );
    // });

    // it('should throw an error if removeBoard fails', async () => {
    //     jest.spyOn(gameInfoModel, 'findByIdAndDelete').mockRejectedValueOnce(new Error('Database error'));
    //     await expect(service.removeGameInfo('507f1f77bcf86cd799439012')).rejects.toThrow(
    //         'Impossible de supprimer le jeux: Database error'
    //     );
    // });

    // it('should throw an error if getAllGames fails', async () => {
    //     jest.spyOn(gameInfoModel, 'find').mockReturnValueOnce({
    //         sort: () => ({
    //             lean: () => ({
    //                 select: () => ({
    //                     exec: jest.fn().mockRejectedValueOnce(new Error('Database error')),
    //                 }),
    //             }),
    //         }),
    //     } as unknown as Query<GameInfoSchema[], GameInfoSchema>);
    //     await expect(service.getAllGames(true)).rejects.toThrow(
    //         'Impossible de trouver le jeux: Database error'
    //     );
    // });

    // it('should throw an error if getBoardById fails', async () => {
    //     jest.spyOn(gameInfoModel, 'findById').mockReturnValueOnce({
    //         lean: () => ({
    //             select: () => ({
    //                 exec: jest.fn().mockRejectedValueOnce(new Error('Database error')),
    //             }),
    //         }),
    //     } as unknown as Query<GameInfoSchema | null, GameInfoSchema>);
    //     await expect(service.getGameInfoById('507f1f77bcf86cd799439011')).rejects.toThrow(
    //         'Impossible de trouver le jeux: Database error'
    //     );
    // });

    // it('should return true if the name is already taken', async () => {
    //     await service.addGameInfo({
    //         name: 'test-game',
    //         description: 'A test board',
    //         gameMode: GameMode.NORMAL,
    //         imageLink: 'fake_path',
    //         modifDate: new Date(),
    //         visibility: true,
    //         size: 'SMALL',
    //         board: boardNormal
    //     } as GameInfoDto);
    //     const isTaken = await service.isNameTaken('test-game');
    //     expect(isTaken).toBe(true);
    // });

    // it('should return false if the name is available', async () => {
    //     const isTaken = await service.isNameTaken('new-game');
    //     expect(isTaken).toBe(false);
    // });

    // it('should add a board', async () => {

    //     const gameInfoDto: GameInfoDto = {
    //         name: 'test-board',
    //         description: 'A test board',
    //         gameMode: GameMode.NORMAL,
    //         modifDate: new Date(),
    //         visibility: true,
    //         size: 'SMALL',
    //         board: boardNormal
    //     };

    //     const result = await service.addGameInfo(gameInfoDto);

    //     expect(result.id).toBeDefined();
    //     expect(result.logs).toEqual([]);
    // });

    // it('should update a board', async () => {
    //     const newBoard = await service.addGameInfo({
    //         name: 'update-test-board',
    //         description: 'Original description',
    //         gameMode: GameMode.NORMAL,
    //         imageLink: 'fake-path',
    //         modifDate: new Date(),
    //         visibility: true,
    //         size: 'SMALL',
    //         board: boardNormal,
    //     } as GameInfoDto);

    //     expect(newBoard.id).toBeDefined();

    //     const updatedBoard = await service.updateGameInfo({
    //         _id: newBoard.id,
    //         name: 'updated-test-board',
    //         description: 'Updated description',
    //         gameMode: GameMode.NORMAL,
    //         modifDate: new Date(),
    //         visibility: true,
    //         size: 'SMALL',
    //         board: boardNormal,
    //     });

    //     expect(updatedBoard.id).toEqual(newBoard.id);
    //     expect(updatedBoard.logs).toEqual([]);
    // });

    // it('should create a new board if updateGameInfo finds no existing board and imageLink is provided', async () => {
    //     const fakeId = '507f1f77bcf86cd799439099';
    //     const response = await service.updateGameInfo({
    //         _id: '507f1f77bcf86cd799439088',
    //         name: 'new-board',
    //         description: 'test description',
    //         gameMode: GameMode.NORMAL,
    //         imageLink: 'valid-image-path',
    //         modifDate: new Date(),
    //         visibility: true,
    //         size: 'SMALL',
    //         board: createBoardNormal(),
    //     } as GameInfoDto);
    //     expect(response.id).not.toEqual(fakeId);
    // });

    // it('should delete a board and its associated image', async () => {
    //     const newBoard = await service.addGameInfo({
    //         name: 'to-delete',
    //         description: 'Temporary board',
    //         gameMode: GameMode.NORMAL,
    //         imageLink: 'fake_path',
    //         modifDate: new Date(),
    //         visibility: true,
    //         size: 'SMALL',
    //         board: boardNormal,
    //     } as GameInfoDto);

    //     expect(newBoard.id).toBeDefined();

    //     const boardImagePath = path.join(PUBLIC_FOLDER, `${newBoard.id}.png`);
    //     fs.writeFileSync(boardImagePath, `${newBoard.id}.png`);

    //     expect(fs.existsSync(boardImagePath)).toBe(true);

    //     mockPreviewService.deleteImage.mockClear();

    //     const deleted = await service.removeGameInfo(newBoard.id);
    //     expect(deleted).toBe(true);

    //     expect(mockPreviewService.deleteImage).toHaveBeenCalledTimes(1);
    //     expect(mockPreviewService.deleteImage).toHaveBeenCalledWith(newBoard.id);
    //     expect(fs.existsSync(boardImagePath)).toBe(false);
    // });

    // it('should return false when deleting a non-existent board', async () => {
    //     const deleted = await service.removeGameInfo('67ab522e4d1253130c9bcffc');
    //     expect(deleted).toBe(false);
    // });

    // describe('GameInfoService - getter Methods', () => {
    //     it('should return all games when visibilityParsing is false', async () => {
    //         await service.addGameInfo({
    //             name: 'Game Visible',
    //             description: 'Un jeu visible',
    //             gameMode: GameMode.NORMAL,
    //             imageLink: 'fake-path',
    //             modifDate: new Date(),
    //             visibility: true,
    //             size: 'SMALL',
    //             board: boardNormal,
    //         } as GameInfoDto);

    //         await service.addGameInfo({
    //             name: 'Game Invisible', description: 'Un jeu invisible',
    //             gameMode: GameMode.NORMAL, imageLink: 'fake-path',
    //             modifDate: new Date(), visibility: false,
    //             size: 'SMALL', board: boardNormal,
    //         } as GameInfoDto);
    //         const allGames = await service.getAllGames(false);
    //         expect(allGames.length).toBeGreaterThanOrEqual(2);
    //         const names = allGames.map((game) => game.name);
    //         expect(names).toEqual(expect.arrayContaining(['Game Visible', 'Game Invisible']));
    //     });

    //     it('should return only visible games when visibilityParsing is true', async () => {
    //         await service.addGameInfo({
    //             name: 'VisibleGameOnly', description: 'Jeu visible',
    //             gameMode: GameMode.NORMAL, imageLink: 'fake-path',
    //             modifDate: new Date(), visibility: true,
    //             size: 'SMALL', board: boardNormal,
    //         } as GameInfoDto);

    //         await service.addGameInfo({
    //             name: 'InvisibleGameOnly', description: 'Jeu invisible',
    //             gameMode: GameMode.NORMAL, imageLink: 'fake-path',
    //             modifDate: new Date(), visibility: false,
    //             size: 'SMALL', board: boardNormal,
    //         } as GameInfoDto);
    //         const visibleGames = await service.getAllGames(true);
    //         const names = visibleGames.map((game) => game.name);
    //         expect(names).toEqual(expect.arrayContaining(['VisibleGameOnly']));
    //         expect(names).not.toEqual(expect.arrayContaining(['InvisibleGameOnly']));
    //     });
    // });
});