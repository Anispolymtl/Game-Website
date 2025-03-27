import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance, match, stub } from 'sinon';
import { BroadcastOperator, Server, Socket } from 'socket.io';
import { DELAY_BEFORE_EMITTING_TIME, MAX_MESSAGE_LENGTH, PRIVATE_ROOM_ID } from './chat.gateway.constants';
import { ChatEvents } from './chat.gateway.events';

describe('ChatGateway', () => {
    let gateway: ChatGateway;
    let logger: SinonStubbedInstance<Logger>;
    let socket: SinonStubbedInstance<Socket>;
    let server: SinonStubbedInstance<Server>;

    beforeEach(async () => {
        logger = createStubInstance(Logger);
        socket = createStubInstance<Socket>(Socket);
        server = createStubInstance<Server>(Server);
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ChatGateway,
                {
                    provide: Logger,
                    useValue: logger,
                },
            ],
        }).compile();

        gateway = module.get<ChatGateway>(ChatGateway);
        // eslint-disable-next-line dot-notation
        gateway['server'] = server;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('validate() message should take account word length', () => {
        const testCases = [
            { word: undefined, isValid: false },
            { word: 'XXXX', isValid: false },
            { word: 'XXXXXX', isValid: true },
            { word: 'XXXXXXX', isValid: true },
        ];
        for (const { word, isValid } of testCases) {
            gateway.validate(socket, word);
            expect(socket.emit.calledWith(ChatEvents.WordValidated, isValid)).toBeTruthy();
        }
    });

    it('validateWithAck() message should take account word length ', () => {
        const testCases = [
            { word: undefined, isValid: false },
            { word: 'XXXX', isValid: false },
            { word: 'XXXXXX', isValid: true },
            { word: 'XXXXXXX', isValid: true },
        ];
        for (const { word, isValid } of testCases) {
            const res = gateway.validateWithAck(socket, word);
            expect(res.isValid).toEqual(isValid);
        }
    });

    it('broadcastAll() should send a mass message to the server', () => {
        gateway.broadcastAll(socket, 'X');
        expect(server.emit.calledWith(ChatEvents.MassMessage, match.any)).toBeTruthy();
    });

    it('joinRoom() should join the socket room', () => {
        gateway.joinRoom(socket);
        expect(socket.join.calledOnce).toBeTruthy();
    });

    it('roomMessage() should not send message if socket not in the room', () => {
        stub(socket, 'rooms').value(new Set());
        gateway.roomMessage(socket, 'X');
        expect(server.to.called).toBeFalsy();
    });

    it('roomMessage() should send message if socket in the room', () => {
        stub(socket, 'rooms').value(new Set([PRIVATE_ROOM_ID]));
        server.to.returns({
            emit: (event: string) => {
                expect(event).toEqual(ChatEvents.RoomMessage);
            },
        } as BroadcastOperator<unknown, unknown>);
        gateway.roomMessage(socket, 'X');
    });

    it('afterInit() should emit time after 1s', () => {
        jest.useFakeTimers();
        gateway.afterInit();
        jest.advanceTimersByTime(DELAY_BEFORE_EMITTING_TIME);
        expect(server.emit.calledWith(ChatEvents.Clock, match.any)).toBeTruthy();
    });

    it('hello message should be sent on connection', () => {
        gateway.handleConnection(socket);
        expect(socket.emit.calledWith(ChatEvents.Hello, match.any)).toBeTruthy();
    });

    it('socket disconnection should be logged', () => {
        gateway.handleDisconnect(socket);
        expect(logger.log.calledOnce).toBeTruthy();
    });

    describe('handleConnection', () => {
        it('should emit a Hello event', () => {
            gateway.handleConnection(socket);
            expect(socket.emit).toHaveBeenCalledWith(ChatEvents.Hello, 'Hello World!');
        });
    });

    describe('joinGameRoom', () => {
        it('should add player to game room and send history', () => {
            const gameSessionId = 'game123';
            const playerName = 'TestPlayer';

            gateway.joinGameRoom(socket, { gameSessionId, playerName });

            expect(socket.join).toHaveBeenCalledWith(gameSessionId);
            expect(socket.data.playerName).toBe(playerName);
            expect(socket.data.gameSessionId).toBe(gameSessionId);
        });

        it('should initialize a new game room if it does not exist', () => {
            const gameSessionId = 'game123';
            const playerName = 'TestPlayer';

            gateway.joinGameRoom(socket, { gameSessionId, playerName });

            // @ts-ignore - Access to private property for testing
            expect(gateway.gameRooms.has(gameSessionId)).toBe(true);
            // @ts-ignore - Access to private property for testing
            expect(gateway.gameRoomHistory.has(gameSessionId)).toBe(true);
        });

        it('should send chat history to player joining existing room', () => {
            const gameSessionId = 'game123';
            const playerName = 'TestPlayer';
            const existingMessage = {
                author: 'Player1',
                content: 'Hello',
                timestamp: '10:00:00',
            };

            // Simulate an existing room with history
            // @ts-ignore - Access to private property for testing
            gateway.gameRooms.set(gameSessionId, new Set(['other-socket']));
            // @ts-ignore - Access to private property for testing
            gateway.gameRoomHistory.set(gameSessionId, [existingMessage]);

            gateway.joinGameRoom(socket, { gameSessionId, playerName });

            expect(socket.emit).toHaveBeenCalledWith(ChatEvents.NewMessage, [existingMessage]);
        });
    });

    describe('leaveGameRoom', () => {
        it('should remove player from game room', () => {
            const gameSessionId = 'game123';
            socket.data.gameSessionId = gameSessionId;
            socket.data.playerName = 'TestPlayer';

            // @ts-ignore - Access to private property for testing
            gateway.gameRooms.set(gameSessionId, new Set([socket.id]));

            gateway.leaveGameRoom(socket);

            expect(socket.leave).toHaveBeenCalledWith(gameSessionId);
            // @ts-ignore - Access to private property for testing
            expect(gateway.gameRooms.get(gameSessionId)?.has(socket.id)).toBe(false);
        });

        it('should do nothing if player is not in a game room', () => {
            gateway.leaveGameRoom(socket);
            expect(socket.leave).not.toHaveBeenCalled();
        });
    });

    describe('handleChatMessage', () => {
        beforeEach(() => {
            // Setup player in a game room
            const gameSessionId = 'game123';
            socket.data.gameSessionId = gameSessionId;
            socket.data.playerName = 'TestPlayer';

            // @ts-ignore - Access to private property for testing
            gateway.gameRooms.set(gameSessionId, new Set([socket.id]));
            // @ts-ignore - Access to private property for testing
            gateway.gameRoomHistory.set(gameSessionId, []);
        });

        it('should broadcast message to game room', () => {
            const messageText = 'Test message';

            gateway.handleChatMessage(socket, messageText);

            expect(server.to).toHaveBeenCalledWith(socket.data.gameSessionId);
            expect(server.emit).toHaveBeenCalledWith(ChatEvents.NewMessage, expect.arrayContaining([
                expect.objectContaining({
                    author: 'TestPlayer',
                    content: messageText,
                })
            ]));
        });

        it('should add message to game room history', () => {
            const messageText = 'Test message';

            gateway.handleChatMessage(socket, messageText);

            // @ts-ignore - Access to private property for testing
            const history = gateway.gameRoomHistory.get(socket.data.gameSessionId);
            expect(history?.length).toBe(1);
            expect(history?.[0].content).toBe(messageText);
            expect(history?.[0].author).toBe('TestPlayer');
        });

        it('should truncate messages that exceed MAX_MESSAGE_LENGTH', () => {
            const longMessage = 'a'.repeat(MAX_MESSAGE_LENGTH + 100);

            gateway.handleChatMessage(socket, longMessage);

            // @ts-ignore - Access to private property for testing
            const history = gateway.gameRoomHistory.get(socket.data.gameSessionId);
            expect(history?.[0].content.length).toBe(MAX_MESSAGE_LENGTH);
        });

        it('should not handle message if player is not in a game room', () => {
            socket.data.gameSessionId = undefined;

            gateway.handleChatMessage(socket, 'Test message');

            expect(server.to).not.toHaveBeenCalled();
            expect(server.emit).not.toHaveBeenCalled();
        });

        it('should not handle empty messages', () => {
            gateway.handleChatMessage(socket, '');
            expect(server.to).not.toHaveBeenCalled();
            expect(server.emit).not.toHaveBeenCalled();

            gateway.handleChatMessage(socket, '   ');
            expect(server.to).not.toHaveBeenCalled();
            expect(server.emit).not.toHaveBeenCalled();
        });
    });

    describe('handleDisconnect', () => {
        it('should remove player from game room on disconnect', () => {
            const gameSessionId = 'game123';
            socket.data.gameSessionId = gameSessionId;
            socket.data.playerName = 'TestPlayer';

            // @ts-ignore - Access to private property for testing
            gateway.gameRooms.set(gameSessionId, new Set([socket.id]));

            // Spy on leaveGameRoom
            jest.spyOn(gateway, 'leaveGameRoom');

            gateway.handleDisconnect(socket);

            expect(gateway.leaveGameRoom).toHaveBeenCalledWith(socket);
        });
    });
});
