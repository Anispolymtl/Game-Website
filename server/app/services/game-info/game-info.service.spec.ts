import { Test, TestingModule } from '@nestjs/testing';
import { GameInfoService } from './game-info.service';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { PreviewImageService } from '@app-server/services/preview-image/preview-image.service';
import { GameInfoSchema } from '@app-server/model/database/game-info.schema';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { GameMode } from '@common/constants';

describe('GameInfoService', () => {
    let service: GameInfoService;
    
    const mockGameInfoModel = {
        findOne: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue({ _id: '123', name: 'Test Game' }),
        }),
        create: jest.fn(),
        findById: jest.fn(),
        findByIdAndUpdate: jest.fn(),
        findByIdAndDelete: jest.fn(),
        find: jest.fn(),
    };

    const mockValidationService = {
        validateGame: jest.fn(),
    };

    const mockPreviewService = {
        deleteImage: jest.fn(),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
        providers: [
            GameInfoService,
            {
              provide: getModelToken(GameInfoSchema.name),
              useValue: mockGameInfoModel,
            },
            {
              provide: BoardValidationService,
              useValue: mockValidationService,
            },
            {
              provide: PreviewImageService,
              useValue: mockPreviewService,
            },
        ],
        }).compile();

        service = module.get<GameInfoService>(GameInfoService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('isNameTaken', () => {
        it('should return true if the game name is taken', async () => {
            mockGameInfoModel.findOne.mockReturnValueOnce({
                exec: jest.fn().mockResolvedValue({ _id: '123', name: 'Test Game' }),
            });

            const result = await service.isNameTaken('Test Game');
            expect(result).toBe(true);
        });

        it('should return false if the game name is not taken', async () => {
            mockGameInfoModel.findOne.mockReturnValueOnce({
                exec: jest.fn().mockResolvedValueOnce(null),
            });

            const result = await service.isNameTaken('New Game');
            expect(result).toBe(false);
        });

        it('should throw an error if an error occurs', async () => {
            const errorMessage = 'Error message';
            mockGameInfoModel.findOne.mockReturnValueOnce({
                exec: jest.fn().mockRejectedValueOnce(new Error(errorMessage)),
            });
            await expect(service.isNameTaken('Test Game')).rejects.toThrowError(`Impossible de trouver le nom: ${errorMessage}`);
        });
    });

    describe('addGameInfo', () => {
        it('should create a new game if the name is not taken and validation passes', async () => {
            const gameInfoDto: GameInfoDto = {
                name: 'New Game',
                description: 'A new game',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            };
  
            mockValidationService.validateGame.mockReturnValue([]);
            mockGameInfoModel.create.mockResolvedValueOnce({ _id: '123', ...gameInfoDto });

            const response = await service.addGameInfo(gameInfoDto);
  
            expect(response.id).toBe('123');  // Vérifier que l'ID est retourné
            expect(response.logs).toEqual([]);  // Vérifier qu'aucun log de validation n'a été retourné
            expect(mockGameInfoModel.create).toHaveBeenCalledWith(gameInfoDto);  // Vérifier que la méthode create a bien été appelée
        });
  
        it('should return validation logs if validation fails', async () => {
            const gameInfoDto: GameInfoDto = {
                name: 'New Game',
                description: 'A new game',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            };
  
            const mockLogs = [{ message: 'Validation failed' }];
            mockValidationService.validateGame.mockReturnValue(mockLogs);
  
            const response = await service.addGameInfo(gameInfoDto);
  
            expect(response.logs).toEqual(mockLogs);
            expect(mockGameInfoModel.create).not.toHaveBeenCalled();
        });
  
        it('should throw an error if an error occurs during game creation', async () => {
            const errorMessage = 'Database error';
            const gameInfoDto: GameInfoDto = {
                name: 'New Game',
                description: 'A new game',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            };
    
            mockValidationService.validateGame.mockReturnValue([]);
            mockGameInfoModel.create.mockRejectedValueOnce(new Error(errorMessage));
  
            await expect(service.addGameInfo(gameInfoDto)).rejects.toThrowError(`Impossible de trouver le jeux: ${errorMessage}`);
        });
    });
  
    describe('updateGameInfo', () => {
        it('should update the game info if validation passes and the game exists', async () => {
            const gameInfoDto: GameInfoDto = {
                _id: '123',
                name: 'Updated Game',
                description: 'An updated game',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            };
      
            mockValidationService.validateGame.mockReturnValue([]);
            mockGameInfoModel.findByIdAndUpdate.mockResolvedValueOnce({ _id: '123', ...gameInfoDto });
        
            const response = await service.updateGameInfo(gameInfoDto);
      
            expect(response.id).toBe('123');
            expect(response.logs).toEqual([]);
            expect(mockGameInfoModel.findByIdAndUpdate).toHaveBeenCalledWith(
                '123',
                gameInfoDto,
                { new: true }
            );
        });
      
        it('should create a new game if the update fails and validation passes', async () => {
            const gameInfoDto: GameInfoDto = {
                _id: '123',
                name: 'New Game',
                description: 'A new game',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            };
        
            mockValidationService.validateGame.mockReturnValue([]);
            mockGameInfoModel.findByIdAndUpdate.mockResolvedValueOnce(null);
            mockGameInfoModel.create.mockResolvedValueOnce({ ...gameInfoDto, _id: '456' });
        
            const response = await service.updateGameInfo(gameInfoDto);
        
            expect(response.id).toBe('456');
            expect(response.logs).toEqual([]);
            expect(mockGameInfoModel.create).toHaveBeenCalledWith(gameInfoDto);
        });
      
        it('should return validation logs if validation fails', async () => {
            const gameInfoDto: GameInfoDto = {
                _id: '123',
                name: 'Existing Game',
                description: 'An existing game',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            };
      
            const mockLogs = [{ message: 'Validation failed' }];
            mockValidationService.validateGame.mockReturnValue(mockLogs);
        
            const response = await service.updateGameInfo(gameInfoDto);
        
            expect(response.logs).toEqual(mockLogs);
            expect(mockGameInfoModel.findByIdAndUpdate).not.toHaveBeenCalled();
        });
      
        it('should throw an error if an error occurs during game update or creation', async () => {
            const errorMessage = 'Database error';
            const gameInfoDto: GameInfoDto = {
                _id: '123',
                name: 'Game Name',
                description: 'A game description',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            };
        
            mockValidationService.validateGame.mockReturnValue([]);
            mockGameInfoModel.findByIdAndUpdate.mockRejectedValueOnce(new Error(errorMessage));
        
            await expect(service.updateGameInfo(gameInfoDto)).rejects.toThrowError(`Impossible de sauvegarder le jeux: ${errorMessage}`);
        });
      });
    
    describe('removeGameInfo', () => {
        it('should delete the game and call the preview service', async () => {
            const gameId = '507f1f77bcf86cd799439011';
            const objectId = new Types.ObjectId(gameId);
            
            mockGameInfoModel.findByIdAndDelete.mockResolvedValueOnce({ _id: gameId });
            mockPreviewService.deleteImage.mockResolvedValueOnce(undefined);
            
            const result = await service.removeGameInfo(gameId);
    
            expect(result).toBe(true);
            expect(mockGameInfoModel.findByIdAndDelete).toHaveBeenCalledWith(objectId);
            expect(mockPreviewService.deleteImage).toHaveBeenCalledWith(gameId);
        });
    
        it('should return false if the game does not exist', async () => {
            const gameId = '507f1f77bcf86cd799439011';
            const objectId = new Types.ObjectId(gameId);
    
            mockGameInfoModel.findByIdAndDelete.mockResolvedValueOnce(null);
            
            const result = await service.removeGameInfo(gameId);
    
            expect(result).toBe(false);
            expect(mockGameInfoModel.findByIdAndDelete).toHaveBeenCalledWith(objectId);
            expect(mockPreviewService.deleteImage).not.toHaveBeenCalled();
        });
    
        it('should throw an error if the deletion fails', async () => {
            const gameId = '507f1f77bcf86cd799439011';
            const errorMessage = 'Error deleting game';
    
            mockGameInfoModel.findByIdAndDelete.mockRejectedValueOnce(new Error(errorMessage));
    
            await expect(service.removeGameInfo(gameId)).rejects.toThrowError(`Impossible de supprimer le jeux: ${errorMessage}`);
        });
    });

    describe('getAllGames', () => {
        it('should return all games', async () => {
            const mockGames = [{ _id: '507f1f77bcf86cd799439011', name: 'Game 1' }, { _id: '507f1f77bcf86cd799439011', name: 'Game 2' }];

            const mockFind = jest.fn().mockReturnValue({
                sort: jest.fn().mockReturnThis(),
                lean: jest.fn().mockReturnThis(),
                select: jest.fn().mockReturnThis(),
                exec: jest.fn().mockResolvedValueOnce(mockGames),
            });
            
            mockGameInfoModel.find = mockFind;
    
            const result = await service.getAllGames(false);
    
            expect(result.length).toBe(2);
            expect(result[0].name).toBe('Game 1');
            expect(mockFind).toHaveBeenCalled();
            expect(mockFind().exec).toHaveBeenCalled();
        });
    
        it('should return only visible games when visibilityParsing is true', async () => {
            const mockGames = [{ _id: '507f1f77bcf86cd799439011', name: 'Visible Game', visibility: true }];
            
            const mockFind = jest.fn().mockReturnValue({
                sort: jest.fn().mockReturnThis(),
                lean: jest.fn().mockReturnThis(),
                select: jest.fn().mockReturnThis(),
                exec: jest.fn().mockResolvedValueOnce(mockGames),
            });
    
            mockGameInfoModel.find = mockFind;
    
            const result = await service.getAllGames(true);
    
            expect(result.length).toBe(1);
            expect(result[0].name).toBe('Visible Game');
        });

        it('should throw an error if unable to find games', async () => {
            const mockFind = jest.fn().mockReturnValue({
                sort: jest.fn().mockReturnThis(),
                lean: jest.fn().mockReturnThis(),
                select: jest.fn().mockReturnThis(),
                exec: jest.fn().mockRejectedValueOnce(new Error('Database error')),
            });
    
            mockGameInfoModel.find = mockFind;
    
            try {
                await service.getAllGames(false);
            } catch (error) {
                expect(error).toBeInstanceOf(Error);
                expect(error.message).toBe('Impossible de trouver le jeux: Database error');
            }
        });
    });
    
    describe('getGameInfoById', () => {
        it('should return the game information when the game exists', async () => {
            const gameId = '507f1f77bcf86cd799439011';
            const mockGame = { _id: gameId, name: 'Test Game', description: 'A test game' };
        
            // Mock findById().select().lean().exec()
            mockGameInfoModel.findById.mockReturnValue({
                select: jest.fn().mockReturnThis(),
                lean: jest.fn().mockReturnThis(),
                exec: jest.fn().mockResolvedValueOnce(mockGame),
            });
        
            const result = await service.getGameInfoById(gameId);
        
            expect(result).toEqual(mockGame);
            expect(mockGameInfoModel.findById).toHaveBeenCalledWith(gameId);
        });
        
        it('should throw an error when the database query fails', async () => {
            const gameId = '507f1f77bcf86cd799439011';
            const errorMessage = 'Database error';
        
            mockGameInfoModel.findById.mockReturnValue({
                select: jest.fn().mockReturnThis(),
                lean: jest.fn().mockReturnThis(),
                exec: jest.fn().mockRejectedValueOnce(new Error(errorMessage)),
            });
        
            await expect(service.getGameInfoById(gameId))
                .rejects
                .toThrow(`Impossible de trouver le jeux: ${errorMessage}`);
        
            expect(mockGameInfoModel.findById).toHaveBeenCalledWith(gameId);
        });
        
    });
});