import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';
import { MAX_MESSAGE_LENGTH, WORD_MIN_LENGTH } from './chat.gateway.constants';
import { ChatMessage, ChatRepository } from './chat.repository';
import { ChatService } from './chat.service';

describe('ChatService', () => {
    let service: ChatService;
    let repository: ChatRepository;
    let logger: Logger;
    let loggerSpy: jest.SpyInstance;
    let loggerWarnSpy: jest.SpyInstance;

    // Constantes de test
    const gameSessionId = 'test-room';
    const socketId = 'socket-123';
    const playerName = 'player1';
    const testMessage: ChatMessage = {
        author: playerName,
        content: 'Hello world',
        timestamp: '12:00:00'
    };

    // Mock pour Socket
    const mockSocket = {
        id: socketId,
        data: {
            gameSessionId: '',
            playerName: '',
            roomId: ''
        },
        rooms: new Set<string>()
    } as unknown as Socket;

    beforeEach(async () => {
        // Reset du mock socket entre les tests
        mockSocket.data = {
            gameSessionId: '',
            playerName: '',
            roomId: ''
        };

        // Création du module de test avec mocks
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ChatService,
                {
                    provide: ChatRepository,
                    useValue: {
                        addMessageToHistory: jest.fn(),
                        getMessageHistory: jest.fn().mockReturnValue([]),
                        deleteRoomHistory: jest.fn(),
                        hasRoom: jest.fn().mockReturnValue(false),
                        ensureRoomExists: jest.fn()
                    }
                },
                Logger
            ],
        }).compile();

        service = module.get<ChatService>(ChatService);
        repository = module.get<ChatRepository>(ChatRepository);
        logger = module.get<Logger>(Logger);

        // Spy les méthodes du logger
        loggerSpy = jest.spyOn(logger, 'log').mockImplementation(() => {});
        loggerWarnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});

        // Mock getCurrentFormattedTime pour des tests déterministes
        jest.spyOn(service as any, 'getCurrentFormattedTime').mockReturnValue('12:00:00');
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('validateWord', () => {
        it('should return true for words longer than minimum length', () => {
            const longWord = 'a'.repeat(WORD_MIN_LENGTH + 1);
            expect(service.validateWord(longWord)).toBeTruthy();
        });

        it('should return false for words shorter than minimum length', () => {
            const shortWord = 'a'.repeat(WORD_MIN_LENGTH);
            expect(service.validateWord(shortWord)).toBeFalsy();
        });

        it('should return false for undefined or null words', () => {
            expect(service.validateWord(undefined as unknown as string)).toBeFalsy();
            expect(service.validateWord(null as unknown as string)).toBeFalsy();
        });
    });

    describe('joinGameRoom', () => {
        it('should add socket to the room and update socket data', () => {
            // Action : ajouter un socket à une salle
            service.joinGameRoom(mockSocket, gameSessionId, playerName);

            // Vérification : la salle existe et le socket y a été ajouté
            expect(service.hasGameRoom(gameSessionId)).toBeTruthy();
            expect(service.getRoomSize(gameSessionId)).toBe(1);

            // Vérification : les données du socket ont été mises à jour
            expect(mockSocket.data.gameSessionId).toBe(gameSessionId);
            expect(mockSocket.data.playerName).toBe(playerName);

            // Vérification : un log a été émis
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(playerName));
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(gameSessionId));
        });
    });

    describe('leaveGameRoom', () => {
        it('should remove socket from room', () => {
            // Préparation : ajouter un socket à une salle
            service.joinGameRoom(mockSocket, gameSessionId, playerName);

            // Action : retirer le socket de la salle
            service.leaveGameRoom(mockSocket, gameSessionId);

            // Vérification : la taille de la salle est réduite
            expect(service.getRoomSize(gameSessionId)).toBe(0);

            // Vérification : un log a été émis
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(playerName));
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining('retiré'));
        });

        it('should clean empty rooms', () => {
            // Préparation : ajouter un socket à une salle
            service.joinGameRoom(mockSocket, gameSessionId, playerName);

            // Action : retirer le socket de la salle
            service.leaveGameRoom(mockSocket, gameSessionId);

            // Vérification : la salle a été nettoyée
            expect(service.hasGameRoom(gameSessionId)).toBeFalsy();
            expect(repository.deleteRoomHistory).toHaveBeenCalledWith(gameSessionId);
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining('nettoyée'));
        });
    });

    describe('processMessage', () => {
        beforeEach(() => {
            // Prépare l'environnement pour tester le traitement de message
            mockSocket.data.gameSessionId = gameSessionId;
            mockSocket.data.playerName = playerName;
        });

        it('should process string message correctly', () => {
            // Préparation
            const messageContent = 'Hello, world!';
            const expectedMessage = {
                author: playerName,
                content: messageContent,
                timestamp: '12:00:00'
            };

            // Action
            const result = service.processMessage(mockSocket, messageContent);

            // Vérification
            expect(result).toEqual(expectedMessage);
            expect(repository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should process object message correctly', () => {
            // Préparation
            const messageObject = {
                content: 'Hello, world!',
                author: 'custom-author'
            };
            const expectedMessage = {
                author: 'custom-author',
                content: messageObject.content,
                timestamp: '12:00:00'
            };

            // Action
            const result = service.processMessage(mockSocket, messageObject);

            // Vérification
            expect(result).toEqual(expectedMessage);
            expect(repository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should return null if no valid game session ID', () => {
            // Préparation
            mockSocket.data.gameSessionId = '';
            mockSocket.data.roomId = '';

            // Action
            const result = service.processMessage(mockSocket, 'Hello');

            // Vérification
            expect(result).toBeNull();
            expect(loggerWarnSpy).toHaveBeenCalledWith(expect.stringContaining('sans ID de salle valide'));
        });

        it('should trim messages longer than MAX_MESSAGE_LENGTH', () => {
            // Préparation
            const longMessage = 'a'.repeat(MAX_MESSAGE_LENGTH + 10);
            const expectedMessage = {
                author: playerName,
                content: 'a'.repeat(MAX_MESSAGE_LENGTH),
                timestamp: '12:00:00'
            };

            // Action
            const result = service.processMessage(mockSocket, longMessage);

            // Vérification
            expect(result).toEqual(expectedMessage);
        });

        it('should return null for empty messages after trimming', () => {
            // Préparation
            const emptyMessage = '   ';

            // Action
            const result = service.processMessage(mockSocket, emptyMessage);

            // Vérification
            expect(result).toBeNull();
            expect(loggerWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Message vide'));
        });

        it('should return null for invalid message format', () => {
            // Préparation
            const invalidMessage = {} as any;

            // Action
            const result = service.processMessage(mockSocket, invalidMessage);

            // Vérification
            expect(result).toBeNull();
            expect(loggerWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Format de message invalide'));
        });

        it('should return null for non-string content', () => {
            // Préparation
            const invalidContent = { content: null } as any;

            // Action
            const result = service.processMessage(mockSocket, invalidContent);

            // Vérification
            expect(result).toBeNull();
            expect(loggerWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Contenu de message invalide'));
        });
    });

    describe('ensureRoomExists', () => {
        it('should create room and initialize set if it does not exist', () => {
            // Action
            service.ensureRoomExists(gameSessionId, socketId);

            // Vérification
            expect(service.hasGameRoom(gameSessionId)).toBeTruthy();
            expect(repository.ensureRoomExists).toHaveBeenCalledWith(gameSessionId);
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining('Création automatique'));
        });

        it('should do nothing if room already exists', () => {
            // Préparation
            service.ensureRoomExists(gameSessionId, socketId);
            loggerSpy.mockClear();
            (repository.ensureRoomExists as jest.Mock).mockClear();

            // Action
            service.ensureRoomExists(gameSessionId, socketId);

            // Vérification
            expect(loggerSpy).not.toHaveBeenCalled();
            expect(repository.ensureRoomExists).not.toHaveBeenCalled();
        });
    });

    describe('cleanRoomIfEmpty', () => {
        it('should clean room if it is empty', () => {
            // Préparation : créer une salle vide
            service.ensureRoomExists(gameSessionId, socketId);

            // Action
            service.cleanRoomIfEmpty(gameSessionId);

            // Vérification
            expect(service.hasGameRoom(gameSessionId)).toBeFalsy();
            expect(repository.deleteRoomHistory).toHaveBeenCalledWith(gameSessionId);
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining('nettoyée'));
        });

        it('should not clean room if it is not empty', () => {
            // Préparation : créer une salle et y ajouter un socket
            service.joinGameRoom(mockSocket, gameSessionId, playerName);
            loggerSpy.mockClear();
            (repository.deleteRoomHistory as jest.Mock).mockClear();

            // Action
            service.cleanRoomIfEmpty(gameSessionId);

            // Vérification
            expect(service.hasGameRoom(gameSessionId)).toBeTruthy();
            expect(repository.deleteRoomHistory).not.toHaveBeenCalled();
            expect(loggerSpy).not.toHaveBeenCalledWith(expect.stringContaining('nettoyée'));
        });
    });

    describe('getGameRoomHistory', () => {
        it('should call repository getMessageHistory', () => {
            // Préparation
            const mockHistory = [testMessage];
            (repository.getMessageHistory as jest.Mock).mockReturnValue(mockHistory);

            // Action
            const result = service.getGameRoomHistory(gameSessionId);

            // Vérification
            expect(result).toBe(mockHistory);
            expect(repository.getMessageHistory).toHaveBeenCalledWith(gameSessionId);
        });
    });

    describe('getCurrentFormattedTime', () => {
        it('should return formatted time string', () => {
            // Restaurer l'implémentation originale
            jest.spyOn(service as any, 'getCurrentFormattedTime').mockRestore();

            // Action
            const time = (service as any).getCurrentFormattedTime();

            // Vérification
            expect(typeof time).toBe('string');
            // Format attendu : HH:MM:SS
            expect(time).toMatch(/^\d{2}:\d{2}:\d{2}$/);
        });
    });

    describe('hasGameRoom', () => {
        it('should return true for existing room', () => {
            // Préparation
            service.ensureRoomExists(gameSessionId, socketId);

            // Vérification
            expect(service.hasGameRoom(gameSessionId)).toBeTruthy();
        });

        it('should return false for non-existent room', () => {
            // Vérification
            expect(service.hasGameRoom('non-existent-room')).toBeFalsy();
        });
    });

    describe('getRoomSize', () => {
        it('should return correct size for existing room', () => {
            // Préparation
            service.joinGameRoom(mockSocket, gameSessionId, playerName);

            // Vérification
            expect(service.getRoomSize(gameSessionId)).toBe(1);
        });

        it('should return 0 for non-existent room', () => {
            // Vérification
            expect(service.getRoomSize('non-existent-room')).toBe(0);
        });
    });
}); 