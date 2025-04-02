import { ChatRepository } from '@app-server/model/database/chat/chat.repository';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';
import { ChatService } from './chat.service';

// Type pour le mock du socket
interface MockSocket extends Partial<Socket> {
    id: string;
    data: {
        gameSessionId: string;
        playerName: string;
        roomId: string;
    };
    rooms: Set<string>;
    join: jest.Mock;
    leave: jest.Mock;
    emit: jest.Mock;
    to: jest.Mock;
    in: jest.Mock;
    broadcast: {
        to: jest.Mock;
        emit: jest.Mock;
    };
}

describe('ChatService', () => {
    let service: ChatService;
    let chatRepository: ChatRepository;
    let logger: Logger;
    let loggerSpy: jest.SpyInstance;

    // Constantes pour les tests
    const gameSessionId = 'test-game-session';
    const socketId = 'test-socket-id';
    const playerName = 'test-player';
    const messageContent = 'Test message';
    const MAX_MESSAGE_LENGTH = 1000; // Valeur arbitraire pour les tests
    const MESSAGE_BUFFER = 100; // Pour le test de trimming du message

    // Mock de Socket
    const createSocketMock = (): MockSocket => {
        return {
            id: socketId,
            data: {
                gameSessionId: '',
                playerName: '',
                roomId: ''
            },
            rooms: new Set<string>([socketId]),
            join: jest.fn(),
            leave: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
            in: jest.fn().mockReturnThis(),
            broadcast: {
                to: jest.fn().mockReturnThis(),
                emit: jest.fn()
            }
        } as MockSocket;
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ChatService,
                {
                    provide: Logger,
                    useValue: {
                        log: jest.fn(),
                        warn: jest.fn(),
                        error: jest.fn()
                    }
                },
                {
                    provide: ChatRepository,
                    useValue: {
                        addMessageToHistory: jest.fn(),
                        getMessageHistory: jest.fn().mockReturnValue([]),
                        deleteRoomHistory: jest.fn(),
                        hasRoom: jest.fn().mockReturnValue(false),
                        ensureRoomExists: jest.fn()
                    }
                }
            ],
        }).compile();

        service = module.get<ChatService>(ChatService);
        chatRepository = module.get<ChatRepository>(ChatRepository);
        logger = module.get<Logger>(Logger);

        loggerSpy = jest.spyOn(logger, 'log');

        // Espionner Date.toLocaleTimeString
        jest.spyOn(Date.prototype, 'toLocaleTimeString').mockReturnValue('12:00:00');
    });

    afterEach(() => {
        jest.clearAllMocks();
        jest.restoreAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('joinGameRoom', () => {
        it('should add socket to game room', () => {
            // Préparation
            const socket = createSocketMock();

            // Action
            service.joinGameRoom(socket as Socket, gameSessionId, playerName);

            // Vérification
            expect(chatRepository.ensureRoomExists).toHaveBeenCalledWith(gameSessionId);
            expect(socket.data.gameSessionId).toEqual(gameSessionId);
            expect(socket.data.playerName).toEqual(playerName);
            expect(loggerSpy).toHaveBeenCalled();
        });
    });

    describe('leaveGameRoom', () => {
        it('should remove socket from game room', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.playerName = playerName;
            socket.data.gameSessionId = gameSessionId;

            // Simuler qu'une salle existe déjà
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set([socketId]));
            (service as { gameRooms: Map<string, Set<string>> }).gameRooms = gameRooms;

            // Action
            service.leaveGameRoom(socket as Socket, gameSessionId);

            // Vérification
            expect(loggerSpy).toHaveBeenCalled();
        });

        it('should clean room if empty', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.playerName = playerName;
            socket.data.gameSessionId = gameSessionId;

            // Simuler qu'une salle existe déjà avec seulement ce socket
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set([socketId]));
            (service as { gameRooms: Map<string, Set<string>> }).gameRooms = gameRooms;

            // Action
            service.leaveGameRoom(socket as Socket, gameSessionId);

            // Vérification
            expect(chatRepository.deleteRoomHistory).toHaveBeenCalledWith(gameSessionId);
            expect(loggerSpy).toHaveBeenCalled();
            expect((service as { gameRooms: Map<string, Set<string>> }).gameRooms.has(gameSessionId)).toBeFalsy();
        });
    });

    describe('processMessage', () => {
        it('should process string message and add to history', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;
            socket.data.playerName = playerName;

            const expectedMessage = {
                author: playerName,
                content: messageContent,
                timestamp: '12:00:00'
            };

            // Action
            const result = service.processMessage(socket as Socket, messageContent);

            // Vérification
            expect(result).toEqual(expectedMessage);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should process object message and add to history', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;

            const messageObj = {
                content: messageContent,
                author: 'custom-author'
            };

            const expectedMessage = {
                author: 'custom-author',
                content: messageContent,
                timestamp: '12:00:00'
            };

            // Action
            const result = service.processMessage(socket as Socket, messageObj);

            // Vérification
            expect(result).toEqual(expectedMessage);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should return null if no gameSessionId', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = ''; // Pas de gameSessionId

            // Action
            const result = service.processMessage(socket as Socket, messageContent);

            // Vérification
            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should return null if message content is empty', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;

            // Action
            const result = service.processMessage(socket as Socket, '');

            // Vérification
            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should trim message content if too long', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;

            // Créer un message très long
            const longMessage = 'A'.repeat(MAX_MESSAGE_LENGTH + MESSAGE_BUFFER);

            // Action
            const result = service.processMessage(socket as Socket, longMessage);

            // Vérification
            expect(result?.content.length).toBeLessThanOrEqual(MAX_MESSAGE_LENGTH);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalled();
        });
    });

    describe('ensureRoomExists', () => {
        it('should create room if it does not exist', () => {
            // Action
            service.ensureRoomExists(gameSessionId);

            // Vérification
            expect(chatRepository.ensureRoomExists).toHaveBeenCalledWith(gameSessionId);
            expect((service as { gameRooms: Map<string, Set<string>> }).gameRooms.has(gameSessionId)).toBeTruthy();
        });

        it('should add socketId if provided', () => {
            // Action
            service.ensureRoomExists(gameSessionId, socketId);

            // Vérification
            expect((service as { gameRooms: Map<string, Set<string>> }).gameRooms.get(gameSessionId)?.has(socketId)).toBeTruthy();
        });
    });

    describe('cleanRoomIfEmpty', () => {
        it('should delete room if empty', () => {
            // Préparation
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>());
            (service as { gameRooms: Map<string, Set<string>> }).gameRooms = gameRooms;

            // Action
            service.cleanRoomIfEmpty(gameSessionId);

            // Vérification
            expect((service as { gameRooms: Map<string, Set<string>> }).gameRooms.has(gameSessionId)).toBeFalsy();
            expect(chatRepository.deleteRoomHistory).toHaveBeenCalledWith(gameSessionId);
        });

        it('should not delete room if not empty', () => {
            // Préparation
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>([socketId]));
            (service as { gameRooms: Map<string, Set<string>> }).gameRooms = gameRooms;

            // Action
            service.cleanRoomIfEmpty(gameSessionId);

            // Vérification
            expect((service as { gameRooms: Map<string, Set<string>> }).gameRooms.has(gameSessionId)).toBeTruthy();
            expect(chatRepository.deleteRoomHistory).not.toHaveBeenCalled();
        });
    });

    describe('getGameRoomHistory', () => {
        it('should return history from repository', () => {
            // Préparation
            const testHistory = [{ author: 'test', content: 'test', timestamp: '12:00:00' }];
            jest.spyOn(chatRepository, 'getMessageHistory').mockReturnValue(testHistory);

            // Action
            const result = service.getGameRoomHistory(gameSessionId);

            // Vérification
            expect(result).toEqual(testHistory);
            expect(chatRepository.getMessageHistory).toHaveBeenCalledWith(gameSessionId);
        });
    });

    describe('hasGameRoom', () => {
        it('should check if game room exists', () => {
            // Préparation
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>([socketId]));
            (service as { gameRooms: Map<string, Set<string>> }).gameRooms = gameRooms;

            // Action & Vérification
            expect(service.hasGameRoom(gameSessionId)).toBeTruthy();
            expect(service.hasGameRoom('non-existent')).toBeFalsy();
        });
    });

    describe('getRoomSize', () => {
        it('should return correct room size', () => {
            // Préparation
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>(['socket1', 'socket2']));
            (service as { gameRooms: Map<string, Set<string>> }).gameRooms = gameRooms;

            // Action & Vérification
            expect(service.getRoomSize(gameSessionId)).toBe(2);
        });

        it('should return 0 for non-existent room', () => {
            expect(service.getRoomSize('non-existent')).toBe(0);
        });
    });
}); 