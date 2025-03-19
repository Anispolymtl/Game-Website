import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { GameMode } from '@common/constants';
import { HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToClass } from 'class-transformer';
import { validate } from 'class-validator';
import { Response } from 'express';
import * as sinon from 'sinon';
import { GameInfoController } from './game-info.controller';

function generateGameDto(): GameInfoDto {
    return {
        _id: '123',
        name: '',
        gameMode: GameMode.NORMAL,
        description: '',
        modifDate: new Date(),
        visibility: false,
        size: 'SMALL',
        board: [[]],
    };
}

describe('GameInfoController', () => {
    let controller: GameInfoController;
    let mockGameInfoService: sinon.SinonStubbedInstance<GameInfoService>;
    let gameInfo: GameInfoDto;
    let res = {} as Response;

    beforeEach(async () => {
        mockGameInfoService = sinon.createStubInstance(GameInfoService);

        const module: TestingModule = await Test.createTestingModule({
            controllers: [GameInfoController],
            providers: [{ provide: GameInfoService, useValue: mockGameInfoService }],
        }).compile();

        gameInfo = generateGameDto();

        controller = module.get<GameInfoController>(GameInfoController);
    });

    it('should validate a correct GameInfoDto', async () => {
        const errors = await validate(plainToClass(GameInfoDto, gameInfo));
        expect(errors.length).toBe(0);
    });

    describe('post-new-game', () => {
        beforeEach(async () => {
            res = {} as Response;
        });

        it('valid game should be created', async () => {
            mockGameInfoService.addGameInfo.resolves({ id: '123', logs: [], visibility: false });

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.CREATED);
                return res;
            };

            res.send = (data) => {
                expect(data.logs.length).toBe(0);
                return res;
            };

            await controller.addGameInfo(gameInfo, res);
        });

        it('invalid game should not be created', async () => {
            mockGameInfoService.addGameInfo.resolves({ id: '123', logs: [{ title: 'Invalid', errors: [] }], visibility: false });

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.BAD_REQUEST);
                return res;
            };

            res.send = (data) => {
                expect(data.logs.length).toBe(1);
                return res;
            };

            await controller.addGameInfo(gameInfo, res);
        });

        it('creating error should return server error', async () => {
            mockGameInfoService.addGameInfo.rejects(new Error('Server Error'));

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
                return res;
            };

            res.send = (data) => {
                expect(data.logs.title).toBe('Erreur du serveur en essayent de sauvegarder le jeux : ');
                return res;
            };

            await controller.addGameInfo(gameInfo, res);
        });
    });

    describe('update-game', () => {
        beforeEach(async () => {
            res = {} as Response;
        });

        it('valid game should be updated', async () => {
            mockGameInfoService.updateGameInfo.resolves({ id: '123', logs: [], visibility: false });

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.OK);
                return res;
            };

            res.send = (data) => {
                expect(data.logs.length).toBe(0);
                return res;
            };

            await controller.updateGameInfo(gameInfo, res);
        });

        it('invalid game should not be updated', async () => {
            mockGameInfoService.updateGameInfo.resolves({ id: '123', logs: [{ title: 'Invalid', errors: [] }], visibility: false });

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.BAD_REQUEST);
                return res;
            };

            res.send = (data) => {
                expect(data.logs.length).toBe(1);
                return res;
            };

            await controller.updateGameInfo(gameInfo, res);
        });

        it('updating error should return server error', async () => {
            mockGameInfoService.updateGameInfo.rejects(new Error('Server Error'));

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
                return res;
            };

            res.send = (data) => {
                expect(data.logs.title).toBe('Erreur du serveur en essayent de sauvegarder le jeux : ');
                return res;
            };

            await controller.updateGameInfo(gameInfo, res);
        });
    });

    describe('delete-game', () => {
        beforeEach(async () => {
            res = {} as Response;
        });

        it('valid id should delete game', async () => {
            mockGameInfoService.removeGameInfo.resolves(true);

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.NO_CONTENT);
                return res;
            };

            res.send = () => {
                return res;
            };

            await controller.deleteGameInfo('123', res);
        });

        it('invalid id should return not found', async () => {
            mockGameInfoService.removeGameInfo.resolves(false);

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.NOT_FOUND);
                return res;
            };

            res.send = () => {
                return res;
            };

            await controller.deleteGameInfo('', res);
        });

        it('deleting error should return server error', async () => {
            mockGameInfoService.removeGameInfo.rejects(new Error('Server Error'));

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
                return res;
            };

            res.send = () => {
                return res;
            };

            await controller.deleteGameInfo('', res);
        });
    });

    describe('get-all-games', () => {
        beforeEach(async () => {
            res = {} as Response;
        });

        it('should get all games', async () => {
            mockGameInfoService.getAllGames.resolves([gameInfo]);

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.OK);
                return res;
            };

            res.send = (data) => {
                expect(data[0]).toBe(gameInfo);
                return res;
            };

            await controller.getAllGames('true', res);
        });

        it('internal error should return server error', async () => {
            mockGameInfoService.getAllGames.rejects(new Error('Server Error'));

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
                return res;
            };

            res.send = (data) => {
                expect(data.message).toBe('Server Error');
                return res;
            };

            await controller.getAllGames('true', res);
        });
    });

    describe('get-game-by-id', () => {
        beforeEach(async () => {
            res = {} as Response;
        });

        it('get by id should return game', async () => {
            mockGameInfoService.getGameInfoById.resolves(gameInfo);

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.OK);
                return res;
            };

            res.send = (data) => {
                expect(data).toBe(gameInfo);
                return res;
            };

            await controller.getGameInfoById('123', res);
        });

        it('a interal error should return a server error', async () => {
            mockGameInfoService.getGameInfoById.rejects(new Error('Server Error'));

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
                return res;
            };

            res.send = (data) => {
                expect(data.message).toBe('Server Error');
                return res;
            };

            await controller.getGameInfoById('', res);
        });
        it('should send a not found error if game not found', async () => {
            mockGameInfoService.getGameInfoById.resolves(null);

            res.status = (code: HttpStatus) => {
                expect(code).toBe(HttpStatus.NOT_FOUND);
                return res;
            };
    
            res.send = (data) => {
                expect(data.message).toBe('Not found');
                return res;
            };
    
            await controller.getGameInfoById('nonexistent-id', res);
        });
    });
});
