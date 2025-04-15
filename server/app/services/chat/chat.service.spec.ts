/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChatRepository } from '@app-server/model/database/chat/chat.repository';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';
import { ChatService } from './chat.service';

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
    const createSocketMock = () => {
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
        } as unknown as Socket;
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
            service.joinGameRoom(socket, gameSessionId, playerName);

            // Vérification
            expect(chatRepository.ensureRoomExists).toHaveBeenCalledWith(gameSessionId);
            expect(socket.data.gameSessionId).toEqual(gameSessionId);
            expect(socket.data.playerName).toEqual(playerName);
            expect(loggerSpy).toHaveBeenCalled();
        });

        it('should handle joining a game room that already exists', () => {
            // Préparation
            const socket = createSocketMock();
            const existingGameRooms = new Map<string, Set<string>>();
            existingGameRooms.set(gameSessionId, new Set<string>());
            (service as any).gameRooms = existingGameRooms;

            // Action
            service.joinGameRoom(socket, gameSessionId, playerName);

            // Vérification
            expect(socket.data.gameSessionId).toEqual(gameSessionId);
            expect(existingGameRooms.get(gameSessionId)?.has(socket.id)).toBeTruthy();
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
            (service as any).gameRooms = gameRooms;

            // Action
            service.leaveGameRoom(socket, gameSessionId);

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
            (service as any).gameRooms = gameRooms;

            // Action
            service.leaveGameRoom(socket, gameSessionId);

            // Vérification
            expect(chatRepository.deleteRoomHistory).toHaveBeenCalledWith(gameSessionId);
            expect(loggerSpy).toHaveBeenCalled();
            expect((service as any).gameRooms.has(gameSessionId)).toBeFalsy();
        });

        it('should handle non-existent game room gracefully', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.playerName = playerName;

            // Salle qui n'existe pas
            const nonExistentRoomId = 'non-existent-room';

            // Action - ne devrait pas lever d'erreur
            expect(() => service.leaveGameRoom(socket, nonExistentRoomId)).not.toThrow();

            // Vérification
            expect(loggerSpy).toHaveBeenCalled();
        });

        it('should handle socket without playerName', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.playerName = ''; // Pas de nom de joueur

            // Simuler qu'une salle existe déjà
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set([socketId]));
            (service as any).gameRooms = gameRooms;

            // Action
            service.leaveGameRoom(socket, gameSessionId);

            // Vérification - devrait utiliser l'ID du socket comme identifiant
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(socketId));
        });

        it('should handle defined Set with missing socketId in leaveGameRoom', () => {
            const socket = createSocketMock();
            // Simuler un gameRooms.get qui renvoie un Set qui n'a pas le socketId
            const mockSet = new Set(['other-socket']);
            const mockDelete = jest.spyOn(mockSet, 'delete');

            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(mockSet),
                delete: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            service.leaveGameRoom(socket, 'test-session');
            expect(mockDelete).toHaveBeenCalledWith(socketId);
        });

        it('should handle edge case for leaveGameRoom with fake delete method', () => {
            const socket = createSocketMock();
            // Créer un mock très spécifique pour la méthode delete du Set
            const mockSet = {
                delete: jest.fn(),
                size: 0,
            };

            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(mockSet),
                delete: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            service.leaveGameRoom(socket, 'test-session');
            expect(mockSet.delete).toHaveBeenCalledWith(socket.id);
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
            const result = service.processMessage(socket, messageContent);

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
            const result = service.processMessage(socket, messageObj);

            // Vérification
            expect(result).toEqual(expectedMessage);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should return null if no gameSessionId', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = ''; // Pas de gameSessionId

            // Action
            const result = service.processMessage(socket, messageContent);

            // Vérification
            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should use roomId if gameSessionId is not present', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = ''; // Pas de gameSessionId
            socket.data.roomId = gameSessionId; // Mais un roomId est présent

            const expectedMessage = {
                author: socketId, // Utilise socketId comme auteur car pas de playerName
                content: messageContent,
                timestamp: '12:00:00'
            };

            // Action
            const result = service.processMessage(socket, messageContent);

            // Vérification
            expect(result).toEqual(expectedMessage);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should return null if message content is empty', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;

            // Action
            const result = service.processMessage(socket, '');

            // Vérification
            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should return null if parsed message is null', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;
            jest.spyOn(service as any, 'parseMessageContent').mockReturnValue(null);

            // Action
            const result = service.processMessage(socket, messageContent);

            // Vérification
            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should return null if parsed message content is missing', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;
            jest.spyOn(service as any, 'parseMessageContent').mockReturnValue({ authorName: 'test' });

            // Action
            const result = service.processMessage(socket, messageContent);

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
            const result = service.processMessage(socket, longMessage);

            // Vérification
            expect(result?.content.length).toBeLessThanOrEqual(MAX_MESSAGE_LENGTH);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalled();
        });

        it('should handle whitespace-only message content', () => {
            // Préparation
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;

            // Action
            const result = service.processMessage(socket, '   ');

            // Vérification - après trimming, le contenu est vide, donc null
            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });
    });

    describe('ensureRoomExists', () => {
        it('should create room if it does not exist', () => {
            // Action
            service.ensureRoomExists(gameSessionId);

            // Vérification
            expect(chatRepository.ensureRoomExists).toHaveBeenCalledWith(gameSessionId);
            expect((service as any).gameRooms.has(gameSessionId)).toBeTruthy();
        });

        it('should add socketId if provided', () => {
            // Action
            service.ensureRoomExists(gameSessionId, socketId);

            // Vérification
            expect((service as any).gameRooms.get(gameSessionId).has(socketId)).toBeTruthy();
        });

        it('should not add socketId if not provided', () => {
            // Action
            service.ensureRoomExists(gameSessionId);

            // Vérification - la salle existe mais est vide
            expect((service as any).gameRooms.get(gameSessionId).size).toBe(0);
        });

        it('should not create room if it already exists', () => {
            // Préparation
            const existingGameRooms = new Map<string, Set<string>>();
            const existingRoom = new Set<string>(['existing-socket']);
            existingGameRooms.set(gameSessionId, existingRoom);
            (service as any).gameRooms = existingGameRooms;

            // Action
            service.ensureRoomExists(gameSessionId);

            // Vérification - ne devrait pas écraser la salle existante
            expect((service as any).gameRooms.get(gameSessionId)).toBe(existingRoom);
            expect(chatRepository.ensureRoomExists).not.toHaveBeenCalled();
        });

        it('should add socketId to existing room if provided', () => {
            // Préparation
            const existingGameRooms = new Map<string, Set<string>>();
            existingGameRooms.set(gameSessionId, new Set<string>(['existing-socket']));
            (service as any).gameRooms = existingGameRooms;

            // Action
            service.ensureRoomExists(gameSessionId, socketId);

            // Vérification - devrait ajouter le socket à la salle existante
            expect((service as any).gameRooms.get(gameSessionId).has(socketId)).toBeTruthy();
            expect((service as any).gameRooms.get(gameSessionId).has('existing-socket')).toBeTruthy();
        });

        it('should add socketId to existing room when provided', () => {
            // Préparation - créer une salle existante
            service.ensureRoomExists(gameSessionId);

            // Action - ajouter un socketId à la salle existante
            service.ensureRoomExists(gameSessionId, socketId);

            // Vérification
            expect((service as any).gameRooms.get(gameSessionId).has(socketId)).toBeTruthy();
        });

        it('should handle defined Set in ensureRoomExists else branch', () => {
            // Créer un vrai Set qu'on peut surveiller
            const mockSet = new Set(['existing-socket']);
            const mockAdd = jest.spyOn(mockSet, 'add');

            // Simuler gameRooms.has() qui renvoie true et .get() qui renvoie notre Set
            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(mockSet),
                set: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            service.ensureRoomExists('test-session', 'test-socket');
            expect(mockAdd).toHaveBeenCalledWith('test-socket');
        });

        it('should handle edge case for ensureRoomExists with both get branches', () => {
            // Première partie: gameRooms.has() == false
            (service as any).gameRooms = {
                has: jest.fn().mockReturnValue(false),
                set: jest.fn(),
                get: jest.fn().mockReturnValue({
                    add: jest.fn(),
                }),
            };

            service.ensureRoomExists('new-room', 'socket-id');
            expect((service as any).gameRooms.set).toHaveBeenCalled();

            // Deuxième partie: gameRooms.has() == true
            const mockAdd = jest.fn();
            (service as any).gameRooms = {
                has: jest.fn().mockReturnValue(true),
                get: jest.fn().mockReturnValue({
                    add: mockAdd,
                }),
            };

            service.ensureRoomExists('existing-room', 'socket-id');
            expect(mockAdd).toHaveBeenCalledWith('socket-id');
        });
    });

    describe('cleanRoomIfEmpty', () => {
        it('should delete room if empty', () => {
            // Préparation
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>());
            (service as any).gameRooms = gameRooms;

            // Action
            service.cleanRoomIfEmpty(gameSessionId);

            // Vérification
            expect((service as any).gameRooms.has(gameSessionId)).toBeFalsy();
            expect(chatRepository.deleteRoomHistory).toHaveBeenCalledWith(gameSessionId);
        });

        it('should not delete room if not empty', () => {
            // Préparation
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>([socketId]));
            (service as any).gameRooms = gameRooms;

            // Action
            service.cleanRoomIfEmpty(gameSessionId);

            // Vérification
            expect((service as any).gameRooms.has(gameSessionId)).toBeTruthy();
            expect(chatRepository.deleteRoomHistory).not.toHaveBeenCalled();
        });

        it('should handle non-existent room gracefully', () => {
            // Préparation
            const gameRooms = new Map<string, Set<string>>();
            (service as any).gameRooms = gameRooms;

            // Action (ne devrait pas lever d'erreur)
            expect(() => service.cleanRoomIfEmpty('non-existent')).not.toThrow();

            // Vérification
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
            (service as any).gameRooms = gameRooms;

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
            (service as any).gameRooms = gameRooms;

            // Action & Vérification
            expect(service.getRoomSize(gameSessionId)).toBe(2);
        });

        it('should return 0 for non-existent room', () => {
            expect(service.getRoomSize('non-existent')).toBe(0);
        });
    });

    describe('parseMessageContent', () => {
        it('should parse string message correctly', () => {
            const socket = createSocketMock();
            socket.data.playerName = playerName;

            const result = (service as any).parseMessageContent(socket, messageContent);

            expect(result).toEqual({
                content: messageContent
            });
        });

        it('should parse object message correctly', () => {
            const socket = createSocketMock();
            const messageObj = {
                content: messageContent,
                author: 'custom-author'
            };

            const result = (service as any).parseMessageContent(socket, messageObj);

            expect(result).toEqual({
                content: messageContent,
                authorName: 'custom-author'
            });
        });

        it('should return null for invalid message format', () => {
            const socket = createSocketMock();
            const warnSpy = jest.spyOn(logger, 'warn');

            // Tester avec un message undefined
            const result2 = (service as any).parseMessageContent(socket, undefined);
            expect(result2).toBeNull();

            // Tester avec un objet invalide (sans contenu)
            const result3 = (service as any).parseMessageContent(socket, {});
            expect(result3).toBeNull();

            expect(warnSpy).toHaveBeenCalled();
        });

        it('should handle object without author property', () => {
            const socket = createSocketMock();
            socket.data.playerName = playerName;

            const messageObj = {
                content: messageContent
                // pas de propriété author
            };

            const result = (service as any).parseMessageContent(socket, messageObj);

            expect(result).toEqual({
                content: messageContent
                // pas d'authorName dans le résultat
            });
        });

        it('should use socket.id when no playerName is available', () => {
            const socket = createSocketMock();
            socket.data.playerName = ''; // Pas de nom de joueur

            // Espionner le logger pour vérifier le message
            const logSpy = jest.spyOn(logger, 'log');

            (service as any).parseMessageContent(socket, messageContent);

            // Vérifier que le message de log contient l'ID du socket
            expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(socketId));
        });
    });

    describe('getCurrentFormattedTime', () => {
        it('should format time correctly', () => {
            const time = (service as any).getCurrentFormattedTime();
            expect(time).toBe('12:00:00');
        });
    });

    describe('getSocketGameSession', () => {
        it('should return roomId if available', () => {
            const socket = createSocketMock();
            socket.data.roomId = 'test-room-id';
            socket.data.gameSessionId = 'test-game-session-id';

            const result = (service as any).getSocketGameSession(socket);

            expect(result).toBe('test-room-id');
        });

        it('should return gameSessionId if roomId is not available', () => {
            const socket = createSocketMock();
            socket.data.roomId = '';
            socket.data.gameSessionId = 'test-game-session-id';

            const result = (service as any).getSocketGameSession(socket);

            expect(result).toBe('test-game-session-id');
        });

        it('should return null if neither roomId nor gameSessionId are available', () => {
            const socket = createSocketMock();
            socket.data.roomId = '';
            socket.data.gameSessionId = '';

            const result = (service as any).getSocketGameSession(socket);

            expect(result).toBeNull();
        });
    });

    describe('edge cases', () => {
        it('should handle undefined gameRooms entry when calling leaveGameRoom', () => {
            // Préparation - suppression de la structure de salle
            (service as any).gameRooms = new Map(); // Salle vide
            const socket = createSocketMock();

            // Action - ne devrait pas lever d'erreur
            service.leaveGameRoom(socket, 'non-existent-room');

            // Vérification - pas besoin d'assertion, le test passe si pas d'erreur
        });

        it('should handle undefined gameRooms entry when calling isValidParsedMessage', () => {
            // Test direct de la méthode isValidParsedMessage
            const result1 = (service as any).isValidParsedMessage(null);
            expect(result1).toBeFalsy();

            const result2 = (service as any).isValidParsedMessage({});
            expect(result2).toBeFalsy();

            const result3 = (service as any).isValidParsedMessage({ content: '' });
            // Une chaîne vide est falsy en JavaScript avec !!
            expect(result3).toBeFalsy();

            const result4 = (service as any).isValidParsedMessage({ content: 'valid content' });
            expect(result4).toBeTruthy();
        });

        it('should handle createChatMessage with empty content', () => {
            const socket = createSocketMock();
            socket.data.playerName = playerName;

            // Message avec contenu qui deviendra vide après trimming
            const result = (service as any).createChatMessage(socket, { content: '   ' }, gameSessionId);

            expect(result).toBeNull();
        });

        it('should handle empty message object in parseMessageContent', () => {
            const socket = createSocketMock();
            const emptyObj = {}; // Objet sans propriété content

            // Le logger.warn devrait être appelé
            const warnSpy = jest.spyOn(logger, 'warn');

            const result = (service as any).parseMessageContent(socket, emptyObj);

            expect(result).toBeNull();
            expect(warnSpy).toHaveBeenCalled();
        });
    });

    describe('hard-to-reach branch cases', () => {
        // Test pour la ligne 22 (this.gameRooms.get(gameSessionId)?.delete(socket.id))
        it('should handle null gameSessionId set in leaveGameRoom', () => {
            const socket = createSocketMock();
            // Simuler un gameRooms qui renvoie undefined quand on appelle .get()
            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(undefined),
                delete: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            // Ne devrait pas lever d'erreur
            service.leaveGameRoom(socket, 'test-session');
        });

        // Test pour la ligne 57 (this.gameRooms.get(gameSessionId)?.add(socketId) après le else if)
        it('should handle null Map.get() in ensureRoomExists else branch', () => {
            // Simuler un gameRooms qui renvoie undefined quand on appelle .get() mais true pour .has()
            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(undefined),
                set: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            // Ne devrait pas lever d'erreur
            service.ensureRoomExists('test-session', 'test-socket');
        });

        // Test pour la ligne 62 (if (this.gameRooms.get(gameSessionId)?.size === 0))
        it('should handle null Map.get() in cleanRoomIfEmpty', () => {
            // Simuler un gameRooms qui renvoie undefined quand on appelle .get()
            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(undefined),
                delete: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            // Ne devrait pas lever d'erreur
            service.cleanRoomIfEmpty('test-session');
        });

        // Test pour la ligne 118 (author: parsedMessage.authorName || socket.data.playerName || socket.id)
        it('should handle different author fallbacks in createChatMessage', () => {
            const socket = createSocketMock();
            socket.data.playerName = ''; // Pas de nom de joueur

            // Test avec authorName défini
            const message1 = (service as any).createChatMessage(
                socket,
                { content: 'test message', authorName: 'test-author' },
                'test-session'
            );
            expect(message1.author).toBe('test-author');

            // Test avec authorName undefined mais playerName défini
            socket.data.playerName = 'player-name';
            const message2 = (service as any).createChatMessage(
                socket,
                { content: 'test message' },
                'test-session'
            );
            expect(message2.author).toBe('player-name');

            // Test avec authorName et playerName undefined, utilisant socket.id
            socket.data.playerName = '';
            const message3 = (service as any).createChatMessage(
                socket,
                { content: 'test message' },
                'test-session'
            );
            expect(message3.author).toBe(socketId);
        });

        it('should handle socket with null data in createChatMessage', () => {
            // Créer un socket avec des propriétés de données manquantes mais pas null
            const socketWithMissingData = {
                id: socketId,
                data: {
                    // data n'a pas de playerName
                }
            } as unknown as Socket;

            const message = (service as any).createChatMessage(
                socketWithMissingData,
                { content: 'test message' },
                'test-session'
            );

            // Devrait utiliser socket.id comme fallback
            expect(message.author).toBe(socketId);
        });

        // Ajouter un test supplémentaire pour la ligne 118 avec une approche différente
        it('should fallback to socket id when socket.data is defined but playerName is undefined', () => {
            // Socket avec data défini mais sans playerName (undefined plutôt que chaîne vide)
            const socket = createSocketMock();
            delete socket.data.playerName; // Retirer complètement la propriété

            const message = (service as any).createChatMessage(
                socket,
                { content: 'test message' },
                gameSessionId
            );

            expect(message.author).toBe(socketId);
        });

        it('should handle all author fallback scenarios in createChatMessage', () => {
            // Test 1: authorName est défini
            const result1 = (service as any).createChatMessage(
                { id: 'socket-id', data: { playerName: 'player-name' } } as Socket,
                { content: 'test', authorName: 'author-name' },
                'room-id'
            );
            expect(result1.author).toBe('author-name');

            // Test 2: authorName n'est pas défini, playerName est défini
            const result2 = (service as any).createChatMessage(
                { id: 'socket-id', data: { playerName: 'player-name' } } as Socket,
                { content: 'test' },
                'room-id'
            );
            expect(result2.author).toBe('player-name');

            // Test 3: ni authorName ni playerName ne sont définis
            const result3 = (service as any).createChatMessage(
                { id: 'socket-id', data: {} } as Socket,
                { content: 'test' },
                'room-id'
            );
            expect(result3.author).toBe('socket-id');
        });
    });

    // Tests combinés pour améliorer la couverture
    it('should handle combined edge cases for maximum coverage', () => {
        // Mock pour tester les branches complexes
        const socketMock = {
            id: 'mock-socket-id',
            data: {},
        } as unknown as Socket;

        // Test 1: leaveGameRoom avec un Set spécial
        const specialDeleteMock = jest.fn();
        const specialSet1 = {
            delete: specialDeleteMock,
            size: 1, // Important pour éviter le nettoyage
        };

        (service as any).gameRooms = new Map();
        (service as any).gameRooms.set = jest.fn();
        (service as any).gameRooms.get = jest.fn().mockReturnValue(specialSet1);
        (service as any).gameRooms.has = jest.fn().mockReturnValue(true);

        service.leaveGameRoom(socketMock, 'test-room');
        expect(specialDeleteMock).toHaveBeenCalledWith('mock-socket-id');

        // Test 2: ensureRoomExists avec un scénario avancé
        const specialAddMock = jest.fn();
        const specialSet2 = {
            add: specialAddMock,
        };

        // Reset les mocks
        jest.clearAllMocks();

        (service as any).gameRooms = new Map();
        (service as any).gameRooms.set = jest.fn();
        (service as any).gameRooms.get = jest.fn().mockReturnValue(specialSet2);
        (service as any).gameRooms.has = jest.fn().mockReturnValue(true);

        service.ensureRoomExists('test-room', 'mock-socket-id');
        expect(specialAddMock).toHaveBeenCalledWith('mock-socket-id');

        // Test 3: tester un socket avec une propriété data vide
        const socketWithoutData = {
            id: 'mock-socket-id',
            data: {} // S'assurer que data existe mais est vide
        } as unknown as Socket;

        const message = (service as any).createChatMessage(
            socketWithoutData,
            { content: 'test message' },
            'test-room'
        );

        // Devrait utiliser l'ID du socket comme dernier recours
        expect(message.author).toBe('mock-socket-id');
    });
}); 