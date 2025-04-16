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

    const gameSessionId = 'test-game-session';
    const socketId = 'test-socket-id';
    const playerName = 'test-player';
    const messageContent = 'Test message';
    const MAX_MESSAGE_LENGTH = 1000;
    const MESSAGE_BUFFER = 100;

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
            const socket = createSocketMock();

            service.joinGameRoom(socket, gameSessionId, playerName);

            expect(chatRepository.ensureRoomExists).toHaveBeenCalledWith(gameSessionId);
            expect(socket.data.gameSessionId).toEqual(gameSessionId);
            expect(socket.data.playerName).toEqual(playerName);
            expect(loggerSpy).toHaveBeenCalled();
        });

        it('should handle joining a game room that already exists', () => {
            const socket = createSocketMock();
            const existingGameRooms = new Map<string, Set<string>>();
            existingGameRooms.set(gameSessionId, new Set<string>());
            (service as any).gameRooms = existingGameRooms;

            service.joinGameRoom(socket, gameSessionId, playerName);

            expect(socket.data.gameSessionId).toEqual(gameSessionId);
            expect(existingGameRooms.get(gameSessionId)?.has(socket.id)).toBeTruthy();
        });
    });

    describe('leaveGameRoom', () => {
        it('should remove socket from game room', () => {
            const socket = createSocketMock();
            socket.data.playerName = playerName;
            socket.data.gameSessionId = gameSessionId;

            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set([socketId]));
            (service as any).gameRooms = gameRooms;

            service.leaveGameRoom(socket, gameSessionId);

            expect(loggerSpy).toHaveBeenCalled();
        });

        it('should clean room if empty', () => {
            const socket = createSocketMock();
            socket.data.playerName = playerName;
            socket.data.gameSessionId = gameSessionId;

            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set([socketId]));
            (service as any).gameRooms = gameRooms;

            service.leaveGameRoom(socket, gameSessionId);

            expect(chatRepository.deleteRoomHistory).toHaveBeenCalledWith(gameSessionId);
            expect(loggerSpy).toHaveBeenCalled();
            expect((service as any).gameRooms.has(gameSessionId)).toBeFalsy();
        });

        it('should handle non-existent game room gracefully', () => {
            const socket = createSocketMock();
            socket.data.playerName = playerName;

            const nonExistentRoomId = 'non-existent-room';

            expect(() => service.leaveGameRoom(socket, nonExistentRoomId)).not.toThrow();

            expect(loggerSpy).toHaveBeenCalled();
        });

        it('should handle socket without playerName', () => {
            const socket = createSocketMock();
            socket.data.playerName = '';

            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set([socketId]));
            (service as any).gameRooms = gameRooms;

            service.leaveGameRoom(socket, gameSessionId);

            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(socketId));
        });

        it('should handle defined Set with missing socketId in leaveGameRoom', () => {
            const socket = createSocketMock();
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
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;
            socket.data.playerName = playerName;

            const expectedMessage = {
                author: playerName,
                content: messageContent,
                timestamp: '12:00:00'
            };

            const result = service.processMessage(socket, messageContent);

            expect(result).toEqual(expectedMessage);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should process object message and add to history', () => {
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

            const result = service.processMessage(socket, messageObj);

            expect(result).toEqual(expectedMessage);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should return null if no gameSessionId', () => {
            const socket = createSocketMock();
            socket.data.gameSessionId = '';

            const result = service.processMessage(socket, messageContent);

            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should use roomId if gameSessionId is not present', () => {
            const socket = createSocketMock();
            socket.data.gameSessionId = '';
            socket.data.roomId = gameSessionId;

            const expectedMessage = {
                author: socketId,
                content: messageContent,
                timestamp: '12:00:00'
            };

            const result = service.processMessage(socket, messageContent);

            expect(result).toEqual(expectedMessage);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalledWith(gameSessionId, expectedMessage);
        });

        it('should return null if message content is empty', () => {
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;

            const result = service.processMessage(socket, '');

            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should return null if parsed message is null', () => {
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;
            jest.spyOn(service as any, 'parseMessageContent').mockReturnValue(null);

            const result = service.processMessage(socket, messageContent);

            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should return null if parsed message content is missing', () => {
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;
            jest.spyOn(service as any, 'parseMessageContent').mockReturnValue({ authorName: 'test' });

            const result = service.processMessage(socket, messageContent);

            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });

        it('should trim message content if too long', () => {
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;

            const longMessage = 'A'.repeat(MAX_MESSAGE_LENGTH + MESSAGE_BUFFER);

            const result = service.processMessage(socket, longMessage);

            expect(result?.content.length).toBeLessThanOrEqual(MAX_MESSAGE_LENGTH);
            expect(chatRepository.addMessageToHistory).toHaveBeenCalled();
        });

        it('should handle whitespace-only message content', () => {
            const socket = createSocketMock();
            socket.data.gameSessionId = gameSessionId;

            const result = service.processMessage(socket, '   ');

            expect(result).toBeNull();
            expect(chatRepository.addMessageToHistory).not.toHaveBeenCalled();
        });
    });

    describe('ensureRoomExists', () => {
        it('should create room if it does not exist', () => {
            service.ensureRoomExists(gameSessionId);

            expect(chatRepository.ensureRoomExists).toHaveBeenCalledWith(gameSessionId);
            expect((service as any).gameRooms.has(gameSessionId)).toBeTruthy();
        });

        it('should add socketId if provided', () => {
            service.ensureRoomExists(gameSessionId, socketId);

            expect((service as any).gameRooms.get(gameSessionId).has(socketId)).toBeTruthy();
        });

        it('should not add socketId if not provided', () => {
            service.ensureRoomExists(gameSessionId);

            expect((service as any).gameRooms.get(gameSessionId).size).toBe(0);
        });

        it('should not create room if it already exists', () => {
            const existingGameRooms = new Map<string, Set<string>>();
            const existingRoom = new Set<string>(['existing-socket']);
            existingGameRooms.set(gameSessionId, existingRoom);
            (service as any).gameRooms = existingGameRooms;

            service.ensureRoomExists(gameSessionId);

            expect((service as any).gameRooms.get(gameSessionId)).toBe(existingRoom);
            expect(chatRepository.ensureRoomExists).not.toHaveBeenCalled();
        });

        it('should add socketId to existing room if provided', () => {
            const existingGameRooms = new Map<string, Set<string>>();
            existingGameRooms.set(gameSessionId, new Set<string>(['existing-socket']));
            (service as any).gameRooms = existingGameRooms;

            service.ensureRoomExists(gameSessionId, socketId);

            expect((service as any).gameRooms.get(gameSessionId).has(socketId)).toBeTruthy();
            expect((service as any).gameRooms.get(gameSessionId).has('existing-socket')).toBeTruthy();
        });

        it('should add socketId to existing room when provided', () => {
            service.ensureRoomExists(gameSessionId);

            service.ensureRoomExists(gameSessionId, socketId);

            expect((service as any).gameRooms.get(gameSessionId).has(socketId)).toBeTruthy();
        });

        it('should handle defined Set in ensureRoomExists else branch', () => {
            const mockSet = new Set(['existing-socket']);
            const mockAdd = jest.spyOn(mockSet, 'add');

            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(mockSet),
                set: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            service.ensureRoomExists('test-session', 'test-socket');
            expect(mockAdd).toHaveBeenCalledWith('test-socket');
        });

        it('should handle edge case for ensureRoomExists with both get branches', () => {
            (service as any).gameRooms = {
                has: jest.fn().mockReturnValue(false),
                set: jest.fn(),
                get: jest.fn().mockReturnValue({
                    add: jest.fn(),
                }),
            };

            service.ensureRoomExists('new-room', 'socket-id');
            expect((service as any).gameRooms.set).toHaveBeenCalled();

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

        it('should add socketId to new room in first branch (if !this.gameRooms.has)', () => {
            const mockAdd = jest.fn();
            const mockSet = { add: mockAdd };
            
            const mockMap = {
              has: jest.fn().mockReturnValue(false),
            // eslint-disable-next-line @typescript-eslint/no-empty-function
              set: jest.fn().mockImplementation(() => {}),
              get: jest.fn().mockReturnValue(mockSet)
            };
            
            (service as any).gameRooms = mockMap;
            
            service.ensureRoomExists(gameSessionId, socketId);
            
            expect(mockMap.has).toHaveBeenCalledWith(gameSessionId);
            expect(mockMap.set).toHaveBeenCalledWith(gameSessionId, expect.any(Object));
            expect(mockMap.get).toHaveBeenCalledWith(gameSessionId);
            expect(mockAdd).toHaveBeenCalledWith(socketId);
            expect(chatRepository.ensureRoomExists).toHaveBeenCalledWith(gameSessionId);
          });
        
          it('should add socketId to existing room in second branch (else if socketId)', () => {
            const mockAdd = jest.fn();
            const mockSet = { add: mockAdd };
            const mockMap = {
              has: jest.fn().mockReturnValue(true),
              get: jest.fn().mockReturnValue(mockSet)
            };
            
            (service as any).gameRooms = mockMap;
            
            service.ensureRoomExists(gameSessionId, socketId);
            
            expect(mockMap.has).toHaveBeenCalledWith(gameSessionId);
            expect(mockMap.get).toHaveBeenCalledWith(gameSessionId);
            expect(mockAdd).toHaveBeenCalledWith(socketId);
            expect(chatRepository.ensureRoomExists).not.toHaveBeenCalled();
          });
          
          it('should handle null gameRooms.get result in both branches', () => {
            (service as any).gameRooms = {
              has: jest.fn().mockReturnValue(false),
              set: jest.fn(),
              get: jest.fn().mockReturnValue(null)
            };
            
            expect(() => {
              service.ensureRoomExists(gameSessionId, socketId);
            }).not.toThrow();
            
            (service as any).gameRooms = {
              has: jest.fn().mockReturnValue(true),
              get: jest.fn().mockReturnValue(null)
            };
            
            expect(() => {
              service.ensureRoomExists(gameSessionId, socketId);
            }).not.toThrow();
          });
    });

    describe('cleanRoomIfEmpty', () => {
        it('should delete room if empty', () => {
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>());
            (service as any).gameRooms = gameRooms;

            service.cleanRoomIfEmpty(gameSessionId);

            expect((service as any).gameRooms.has(gameSessionId)).toBeFalsy();
            expect(chatRepository.deleteRoomHistory).toHaveBeenCalledWith(gameSessionId);
        });

        it('should not delete room if not empty', () => {
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>([socketId]));
            (service as any).gameRooms = gameRooms;

            service.cleanRoomIfEmpty(gameSessionId);

            expect((service as any).gameRooms.has(gameSessionId)).toBeTruthy();
            expect(chatRepository.deleteRoomHistory).not.toHaveBeenCalled();
        });

        it('should handle non-existent room gracefully', () => {
            const gameRooms = new Map<string, Set<string>>();
            (service as any).gameRooms = gameRooms;

            expect(() => service.cleanRoomIfEmpty('non-existent')).not.toThrow();

            expect(chatRepository.deleteRoomHistory).not.toHaveBeenCalled();
        });
    });

    describe('getGameRoomHistory', () => {
        it('should return history from repository', () => {
            const testHistory = [{ author: 'test', content: 'test', timestamp: '12:00:00' }];
            jest.spyOn(chatRepository, 'getMessageHistory').mockReturnValue(testHistory);

            const result = service.getGameRoomHistory(gameSessionId);

            expect(result).toEqual(testHistory);
            expect(chatRepository.getMessageHistory).toHaveBeenCalledWith(gameSessionId);
        });
    });

    describe('hasGameRoom', () => {
        it('should check if game room exists', () => {
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>([socketId]));
            (service as any).gameRooms = gameRooms;

            expect(service.hasGameRoom(gameSessionId)).toBeTruthy();
            expect(service.hasGameRoom('non-existent')).toBeFalsy();
        });
    });

    describe('getRoomSize', () => {
        it('should return correct room size', () => {
            const gameRooms = new Map<string, Set<string>>();
            gameRooms.set(gameSessionId, new Set<string>(['socket1', 'socket2']));
            (service as any).gameRooms = gameRooms;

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

            const result2 = (service as any).parseMessageContent(socket, undefined);
            expect(result2).toBeNull();

            const result3 = (service as any).parseMessageContent(socket, {});
            expect(result3).toBeNull();

            expect(warnSpy).toHaveBeenCalled();
        });

        it('should handle object without author property', () => {
            const socket = createSocketMock();
            socket.data.playerName = playerName;

            const messageObj = {
                content: messageContent
            };

            const result = (service as any).parseMessageContent(socket, messageObj);

            expect(result).toEqual({
                content: messageContent
            });
        });

        it('should use socket.id when no playerName is available', () => {
            const socket = createSocketMock();
            socket.data.playerName = '';

            const logSpy = jest.spyOn(logger, 'log');

            (service as any).parseMessageContent(socket, messageContent);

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
            (service as any).gameRooms = new Map();
            const socket = createSocketMock();

            service.leaveGameRoom(socket, 'non-existent-room');
        });

        it('should handle undefined gameRooms entry when calling isValidParsedMessage', () => {
            const result1 = (service as any).isValidParsedMessage(null);
            expect(result1).toBeFalsy();

            const result2 = (service as any).isValidParsedMessage({});
            expect(result2).toBeFalsy();

            const result3 = (service as any).isValidParsedMessage({ content: '' });
            expect(result3).toBeFalsy();

            const result4 = (service as any).isValidParsedMessage({ content: 'valid content' });
            expect(result4).toBeTruthy();
        });

        it('should handle createChatMessage with empty content', () => {
            const socket = createSocketMock();
            socket.data.playerName = playerName;

            const result = (service as any).createChatMessage(socket, { content: '   ' }, gameSessionId);

            expect(result).toBeNull();
        });

        it('should handle empty message object in parseMessageContent', () => {
            const socket = createSocketMock();
            const emptyObj = {};

            const warnSpy = jest.spyOn(logger, 'warn');

            const result = (service as any).parseMessageContent(socket, emptyObj);

            expect(result).toBeNull();
            expect(warnSpy).toHaveBeenCalled();
        });
    });

    describe('hard-to-reach branch cases', () => {
        it('should handle null gameSessionId set in leaveGameRoom', () => {
            const socket = createSocketMock();
            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(undefined),
                delete: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            service.leaveGameRoom(socket, 'test-session');
        });

        it('should handle null Map.get() in ensureRoomExists else branch', () => {
            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(undefined),
                set: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            service.ensureRoomExists('test-session', 'test-socket');
        });

        it('should handle null Map.get() in cleanRoomIfEmpty', () => {
            (service as any).gameRooms = {
                get: jest.fn().mockReturnValue(undefined),
                delete: jest.fn(),
                has: jest.fn().mockReturnValue(true),
            };

            service.cleanRoomIfEmpty('test-session');
        });

        it('should handle different author fallbacks in createChatMessage', () => {
            const socket = createSocketMock();
            socket.data.playerName = '';

            const message1 = (service as any).createChatMessage(
                socket,
                { content: 'test message', authorName: 'test-author' },
                'test-session'
            );
            expect(message1.author).toBe('test-author');

            socket.data.playerName = 'player-name';
            const message2 = (service as any).createChatMessage(
                socket,
                { content: 'test message' },
                'test-session'
            );
            expect(message2.author).toBe('player-name');

            socket.data.playerName = '';
            const message3 = (service as any).createChatMessage(
                socket,
                { content: 'test message' },
                'test-session'
            );
            expect(message3.author).toBe(socketId);
        });

        it('should handle socket with null data in createChatMessage', () => {
            const socketWithMissingData = {
                id: socketId,
                data: {
                }
            } as unknown as Socket;

            const message = (service as any).createChatMessage(
                socketWithMissingData,
                { content: 'test message' },
                'test-session'
            );

            expect(message.author).toBe(socketId);
        });

        it('should fallback to socket id when socket.data is defined but playerName is undefined', () => {
            const socket = createSocketMock();
            delete socket.data.playerName;

            const message = (service as any).createChatMessage(
                socket,
                { content: 'test message' },
                gameSessionId
            );

            expect(message.author).toBe(socketId);
        });

        it('should handle all author fallback scenarios in createChatMessage', () => {
            const result1 = (service as any).createChatMessage(
                { id: 'socket-id', data: { playerName: 'player-name' } } as Socket,
                { content: 'test', authorName: 'author-name' },
                'room-id'
            );
            expect(result1.author).toBe('author-name');

            const result2 = (service as any).createChatMessage(
                { id: 'socket-id', data: { playerName: 'player-name' } } as Socket,
                { content: 'test' },
                'room-id'
            );
            expect(result2.author).toBe('player-name');

            const result3 = (service as any).createChatMessage(
                { id: 'socket-id', data: {} } as Socket,
                { content: 'test' },
                'room-id'
            );
            expect(result3.author).toBe('socket-id');
        });
    });

    it('should handle combined edge cases for maximum coverage', () => {
        const socketMock = {
            id: 'mock-socket-id',
            data: {},
        } as unknown as Socket;

        const specialDeleteMock = jest.fn();
        const specialSet1 = {
            delete: specialDeleteMock,
            size: 1,
        };

        (service as any).gameRooms = new Map();
        (service as any).gameRooms.set = jest.fn();
        (service as any).gameRooms.get = jest.fn().mockReturnValue(specialSet1);
        (service as any).gameRooms.has = jest.fn().mockReturnValue(true);

        service.leaveGameRoom(socketMock, 'test-room');
        expect(specialDeleteMock).toHaveBeenCalledWith('mock-socket-id');

        const specialAddMock = jest.fn();
        const specialSet2 = {
            add: specialAddMock,
        };

        jest.clearAllMocks();

        (service as any).gameRooms = new Map();
        (service as any).gameRooms.set = jest.fn();
        (service as any).gameRooms.get = jest.fn().mockReturnValue(specialSet2);
        (service as any).gameRooms.has = jest.fn().mockReturnValue(true);

        service.ensureRoomExists('test-room', 'mock-socket-id');
        expect(specialAddMock).toHaveBeenCalledWith('mock-socket-id');

        const socketWithoutData = {
            id: 'mock-socket-id',
            data: {}
        } as unknown as Socket;

        const message = (service as any).createChatMessage(
            socketWithoutData,
            { content: 'test message' },
            'test-room'
        );

        expect(message.author).toBe('mock-socket-id');
    });
}); 