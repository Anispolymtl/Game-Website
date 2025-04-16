/* eslint-disable @typescript-eslint/no-explicit-any */
import { DELAY_BEFORE_EMITTING_TIME, PRIVATE_ROOM_ID } from '@app-server/constants/constants';
import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { ChatMessage } from '@app-server/model/database/chat/chat.repository';
import { ChatService } from '@app-server/services/chat/chat.service';
import { ChatEvents } from '@common/socket-events';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { createStubInstance, SinonStubbedInstance, stub } from 'sinon';

describe('ChatGateway', () => {
    let gateway: ChatGateway;
    let chatService: SinonStubbedInstance<ChatService>;
    let logger: SinonStubbedInstance<Logger>;
    let socket: any;
    let server: any;

    const gameSessionId = 'test-room';
    const socketId = 'socket-123';
    const playerName = 'player1';
    const messageContent = 'Hello world';
    const testMessage: ChatMessage = {
        author: playerName,
        content: messageContent,
        timestamp: '12:00:00'
    };

    beforeEach(async () => {
        logger = createStubInstance(Logger);
        chatService = createStubInstance<ChatService>(ChatService);

        socket = {
            id: socketId,
            data: {
                gameSessionId: '',
                playerName: '',
                roomId: ''
            },
            rooms: new Set<string>([socketId]),
            join: stub(),
            leave: stub(),
            emit: stub()
        };

        socket.rooms.has = stub().returns(false);

        (chatService as any).getGameRoomHistory = stub().returns([testMessage]);
        (chatService as any).hasGameRoom = stub().returns(true);
        (chatService as any).getRoomSize = stub().returns(1);
        (chatService as any).processMessage = stub().returns(testMessage);
        (chatService as any).joinGameRoom = stub();
        (chatService as any).leaveGameRoom = stub();

        server = {
            emit: stub(),
            to: stub().returns({
                emit: stub()
            }),
            in: stub().returns({
                allSockets: stub().resolves(new Set([socketId])),
                emit: stub()
            })
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ChatGateway,
                { provide: Logger, useValue: logger },
                { provide: ChatService, useValue: chatService }
            ],
        }).compile();

        gateway = module.get<ChatGateway>(ChatGateway);
        (gateway as any).server = server;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('afterInit', () => {
        it('should set up a timer for emitting time', () => {
            jest.useFakeTimers();

            gateway.afterInit();

            jest.advanceTimersByTime(DELAY_BEFORE_EMITTING_TIME);
            expect(server.emit.called).toBeTruthy();

            jest.useRealTimers();
        });
    });

    describe('handleConnection', () => {
        it('should log connection and emit hello message', () => {
            gateway.handleConnection(socket);
            expect(socket.emit.calledWith(ChatEvents.Hello, 'Hello World!')).toBeTruthy();
        });
    });

    describe('handleDisconnect', () => {
        it('should log disconnection and clean up', () => {
            socket.data.gameSessionId = gameSessionId;
            socket.rooms.add(gameSessionId);

            gateway.handleDisconnect(socket);

            expect(chatService['leaveGameRoom'].calledWith(socket, gameSessionId)).toBeTruthy();
        });

        it('should handle disconnection without gameSessionId', () => {
            gateway.handleDisconnect(socket);
            expect(chatService['leaveGameRoom'].called).toBeFalsy();
        });

        it('should handle disconnection with gameSessionId and socket in the room', () => {
            socket.data.gameSessionId = gameSessionId;
            socket.rooms = [socketId, gameSessionId];

            gateway.handleDisconnect(socket);

            expect(socket.leave.calledWith(gameSessionId)).toBeTruthy();
            expect((chatService as any).leaveGameRoom.calledWith(socket, gameSessionId)).toBeTruthy();
        });

        it('should handle disconnection with gameSessionId but socket not in the room', () => {
            socket.data.gameSessionId = gameSessionId;
            socket.rooms = [socketId];

            gateway.handleDisconnect(socket);

            expect(socket.leave.called).toBeFalsy();
            expect((chatService as any).leaveGameRoom.calledWith(socket, gameSessionId)).toBeTruthy();
        });

        it('should handle disconnection with gameSessionId and socket.rooms undefined', () => {
            socket.data.gameSessionId = gameSessionId;
            socket.rooms = undefined;

            gateway.handleDisconnect(socket);

            expect(socket.leave.called).toBeFalsy();
            expect((chatService as any).leaveGameRoom.calledWith(socket, gameSessionId)).toBeTruthy();
        });
    });

    describe('broadcastAll', () => {
        it('should emit message to all clients', () => {
            const message = 'broadcast message';

            gateway.broadcastAll(socket, message);

            expect(server.emit.calledWith(ChatEvents.MassMessage, `${socketId} : ${message}`)).toBeTruthy();
        });
    });

    describe('joinRoom', () => {
        it('should add socket to private room', () => {
            gateway.joinRoom(socket);

            expect(socket.join.calledWith(PRIVATE_ROOM_ID)).toBeTruthy();
        });
    });

    describe('roomMessage', () => {
        it('should broadcast message to room if socket is in room', () => {
            const message = 'room message';
            socket.rooms.add(PRIVATE_ROOM_ID);
            socket.rooms.has = stub().returns(true);

            gateway.roomMessage(socket, message);

            expect(server.to.calledWith(PRIVATE_ROOM_ID)).toBeTruthy();
        });

        it('should not send message if socket is not in room', () => {
            const message = 'room message';
            socket.rooms.has = stub().returns(false);

            gateway.roomMessage(socket, message);

            expect(server.to.called).toBeFalsy();
        });
    });

    describe('joinGameRoom', () => {
        it('should handle normal join', () => {
            socket.data.roomId = gameSessionId;

            gateway.joinGameRoom(socket, playerName);

            expect(chatService['joinGameRoom'].calledWith(socket, gameSessionId, playerName)).toBeTruthy();
            expect(chatService['getGameRoomHistory'].calledWith(gameSessionId)).toBeTruthy();
            expect(socket.emit.calledWith(ChatEvents.NewMessage, [testMessage])).toBeTruthy();
        });

        it('should handle join with empty history', () => {
            socket.data.roomId = gameSessionId;
            (chatService as any).getGameRoomHistory.returns([]);

            gateway.joinGameRoom(socket, playerName);

            expect((chatService as any).joinGameRoom.calledWith(socket, gameSessionId, playerName)).toBeTruthy();
            expect((chatService as any).getGameRoomHistory.calledWith(gameSessionId)).toBeTruthy();
            expect(socket.emit.calledWith(ChatEvents.NewMessage, [])).toBeFalsy();
        });

        it('should handle join when room does not exist', () => {
            socket.data.roomId = gameSessionId;
            (chatService as any).hasGameRoom.returns(false);

            gateway.joinGameRoom(socket, playerName);

            expect((chatService as any).joinGameRoom.calledWith(socket, gameSessionId, playerName)).toBeTruthy();
        });
    });

    describe('leaveGameRoom', () => {
        it('should make socket leave game room', () => {
            socket.data.gameSessionId = gameSessionId;

            gateway.leaveGameRoom(socket);

            expect(chatService['leaveGameRoom'].calledWith(socket, gameSessionId)).toBeTruthy();
            expect(logger.log.called).toBeTruthy();
        });

        it('should do nothing when no game session ID', () => {
            gateway.leaveGameRoom(socket);

            expect(chatService['leaveGameRoom'].called).toBeFalsy();
        });
    });

    describe('handleChatMessage', () => {
        it('should process and broadcast string message', async () => {
            socket.data.gameSessionId = gameSessionId;

            gateway.handleChatMessage(socket, messageContent);

            expect(chatService['processMessage'].calledWith(socket, messageContent)).toBeTruthy();
            expect(server.to.calledWith(gameSessionId)).toBeTruthy();

            await Promise.resolve();
        });

        it('should process and broadcast object message', async () => {
            socket.data.gameSessionId = gameSessionId;
            const messageObject = { content: messageContent, author: playerName };

            gateway.handleChatMessage(socket, messageObject);

            expect(chatService['processMessage'].calledWith(socket, messageObject)).toBeTruthy();
            expect(server.to.calledWith(gameSessionId)).toBeTruthy();

            await Promise.resolve();
        });

        it('should handle message with no game session ID', () => {
            gateway.handleChatMessage(socket, messageContent);

            expect(logger.warn.calledWith(`Message reçu de ${socketId} sans ID de salle valide`)).toBeTruthy();
            expect(chatService['processMessage'].called).toBeFalsy();
        });

        it('should do nothing if processMessage returns null', () => {
            socket.data.gameSessionId = gameSessionId;
            chatService['processMessage'].returns(null);

            gateway.handleChatMessage(socket, messageContent);

            expect(server.to.called).toBeFalsy();
        });
    });

    describe('private methods', () => {
        describe('broadcastMessage', () => {
            it('should check socket count and broadcast message', async () => {
                const broadcastMessage = async (roomId: string, message: ChatMessage) => {
                    return (gateway as any).broadcastMessage(roomId, message);
                };

                await broadcastMessage(gameSessionId, testMessage);

                expect(server.in.calledWith(gameSessionId)).toBeTruthy();
                expect(logger.log.called).toBeTruthy();
                expect(server.to.calledWith(gameSessionId)).toBeTruthy();
            });

            it('should warn if no sockets in room', async () => {
                server.in = stub().returns({
                    allSockets: stub().resolves(new Set([]))
                });

                const broadcastMessage = async (roomId: string, message: ChatMessage) => {
                    return (gateway as any).broadcastMessage(roomId, message);
                };

                await broadcastMessage(gameSessionId, testMessage);

                expect(logger.warn.called).toBeTruthy();
            });
        });

        describe('emitTime', () => {
            it('should emit current time to all clients', () => {
                const originalToLocaleTimeString = Date.prototype.toLocaleTimeString;
                Date.prototype.toLocaleTimeString = jest.fn().mockReturnValue('12:34:56');

                const emitTime = () => {
                    return (gateway as any).emitTime();
                };

                emitTime();

                expect(server.emit.calledWith(ChatEvents.Clock, '12:34:56')).toBeTruthy();

                Date.prototype.toLocaleTimeString = originalToLocaleTimeString;
            });
        });
    });
});
