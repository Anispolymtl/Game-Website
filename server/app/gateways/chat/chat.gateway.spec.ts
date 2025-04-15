/* eslint-disable @typescript-eslint/no-explicit-any */
import { DELAY_BEFORE_EMITTING_TIME, PRIVATE_ROOM_ID } from '@app-server/constants/constants';
import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { ChatMessage } from '@app-server/model/database/chat/chat.repository';
import { ChatService } from '@app-server/services/chat/chat.service';
import { ChatEvents } from '@common/socket-events';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { createStubInstance, SinonStubbedInstance, stub } from 'sinon';

// Tests du ChatGateway - Nous utilisons 'as any' pour accéder aux propriétés privées dans les tests
describe('ChatGateway', () => {
    let gateway: ChatGateway;
    let chatService: SinonStubbedInstance<ChatService>;
    let logger: SinonStubbedInstance<Logger>;
    let socket: any;
    let server: any;

    // Constantes de test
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
        // Créer les mocks/stubs
        logger = createStubInstance(Logger);
        chatService = createStubInstance<ChatService>(ChatService);

        // Créer un mock de Socket avec des propriétés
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

        // Ajouter la méthode has au Set rooms
        socket.rooms.has = stub().returns(false);

        // Stub des méthodes du service
        (chatService as any).getGameRoomHistory = stub().returns([testMessage]);
        (chatService as any).hasGameRoom = stub().returns(true);
        (chatService as any).getRoomSize = stub().returns(1);
        (chatService as any).processMessage = stub().returns(testMessage);
        (chatService as any).joinGameRoom = stub();
        (chatService as any).leaveGameRoom = stub();

        // Mock plus complet du serveur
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
        // Définir le serveur mock
        (gateway as any).server = server;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('afterInit', () => {
        it('should set up a timer for emitting time', () => {
            jest.useFakeTimers();

            // Action
            gateway.afterInit();

            // Avancer les timers et vérifier l'appel au serveur
            jest.advanceTimersByTime(DELAY_BEFORE_EMITTING_TIME);
            expect(server.emit.called).toBeTruthy();

            jest.useRealTimers();
        });
    });

    describe('handleConnection', () => {
        it('should log connection and emit hello message', () => {
            // Action
            gateway.handleConnection(socket);

            // Vérification
            expect(logger.log.calledOnce).toBeTruthy();
            expect(socket.emit.calledWith(ChatEvents.Hello, 'Hello World!')).toBeTruthy();
        });
    });

    describe('handleDisconnect', () => {
        it('should log disconnection and clean up', () => {
            // Préparation
            socket.data.gameSessionId = gameSessionId;
            socket.rooms.add(gameSessionId);

            // Action
            gateway.handleDisconnect(socket);

            // Vérification
            expect(logger.log.calledWith(`Déconnexion par l'utilisateur avec id : ${socketId}`)).toBeTruthy();
            expect((chatService as any).leaveGameRoom.calledWith(socket, gameSessionId)).toBeTruthy();
        });

        it('should handle disconnection without gameSessionId', () => {
            // Action
            gateway.handleDisconnect(socket);

            // Vérification
            expect(logger.log.calledWith(`Déconnexion par l'utilisateur avec id : ${socketId}`)).toBeTruthy();
            expect((chatService as any).leaveGameRoom.called).toBeFalsy();
        });

        it('should handle disconnection with gameSessionId and socket in the room', () => {
            // Préparation
            socket.data.gameSessionId = gameSessionId;
            // Simuler que socket.rooms est un tableau et inclut gameSessionId
            socket.rooms = [socketId, gameSessionId];

            // Action
            gateway.handleDisconnect(socket);

            // Vérification
            expect(logger.log.calledWith(`Déconnexion par l'utilisateur avec id : ${socketId}`)).toBeTruthy();
            expect(logger.log.calledWith(`Socket ${socketId} est toujours dans la salle socket.io ${gameSessionId} - nettoyage`)).toBeTruthy();
            expect(socket.leave.calledWith(gameSessionId)).toBeTruthy();
            expect((chatService as any).leaveGameRoom.calledWith(socket, gameSessionId)).toBeTruthy();
        });

        it('should handle disconnection with gameSessionId but socket not in the room', () => {
            // Préparation
            socket.data.gameSessionId = gameSessionId;
            // Simuler que socket.rooms est un tableau mais n'inclut pas gameSessionId
            socket.rooms = [socketId];

            // Action
            gateway.handleDisconnect(socket);

            // Vérification
            expect(logger.log.calledWith(`Déconnexion par l'utilisateur avec id : ${socketId}`)).toBeTruthy();
            // Ne devrait pas appeler socket.leave
            expect(socket.leave.called).toBeFalsy();
            // Mais devrait toujours appeler leaveGameRoom
            expect((chatService as any).leaveGameRoom.calledWith(socket, gameSessionId)).toBeTruthy();
        });

        it('should handle disconnection with gameSessionId and socket.rooms undefined', () => {
            // Préparation
            socket.data.gameSessionId = gameSessionId;
            // Simuler que socket.rooms est undefined
            socket.rooms = undefined;

            // Action
            gateway.handleDisconnect(socket);

            // Vérification
            expect(logger.log.calledWith(`Déconnexion par l'utilisateur avec id : ${socketId}`)).toBeTruthy();
            // Ne devrait pas appeler socket.leave
            expect(socket.leave.called).toBeFalsy();
            // Mais devrait toujours appeler leaveGameRoom
            expect((chatService as any).leaveGameRoom.calledWith(socket, gameSessionId)).toBeTruthy();
        });
    });

    describe('broadcastAll', () => {
        it('should emit message to all clients', () => {
            // Préparation
            const message = 'broadcast message';

            // Action
            gateway.broadcastAll(socket, message);

            // Vérification
            expect(server.emit.calledWith(ChatEvents.MassMessage, `${socketId} : ${message}`)).toBeTruthy();
        });
    });

    describe('joinRoom', () => {
        it('should add socket to private room', () => {
            // Action
            gateway.joinRoom(socket);

            // Vérification
            expect(socket.join.calledWith(PRIVATE_ROOM_ID)).toBeTruthy();
        });
    });

    describe('roomMessage', () => {
        it('should broadcast message to room if socket is in room', () => {
            // Préparation
            const message = 'room message';
            socket.rooms.add(PRIVATE_ROOM_ID);
            socket.rooms.has = stub().returns(true);

            // Action
            gateway.roomMessage(socket, message);

            // Vérification
            expect(server.to.calledWith(PRIVATE_ROOM_ID)).toBeTruthy();
        });

        it('should not send message if socket is not in room', () => {
            // Préparation
            const message = 'room message';
            socket.rooms.has = stub().returns(false);

            // Action
            gateway.roomMessage(socket, message);

            // Vérification
            expect(server.to.called).toBeFalsy();
        });
    });

    describe('joinGameRoom', () => {
        it('should handle normal join', () => {
            // Préparation
            const params = { playerName };
            socket.data.roomId = gameSessionId;

            // Action
            gateway.joinGameRoom(socket, params);

            // Vérification
            expect((chatService as any).joinGameRoom.calledWith(socket, gameSessionId, playerName)).toBeTruthy();
            expect((chatService as any).getGameRoomHistory.calledWith(gameSessionId)).toBeTruthy();
            expect(socket.emit.calledWith(ChatEvents.NewMessage, [testMessage])).toBeTruthy();
        });

        it('should handle join with empty history', () => {
            // Préparation
            const params = { playerName };
            socket.data.roomId = gameSessionId;
            // Surcharger le stub pour retourner un historique vide
            (chatService as any).getGameRoomHistory.returns([]);

            // Action
            gateway.joinGameRoom(socket, params);

            // Vérification
            expect((chatService as any).joinGameRoom.calledWith(socket, gameSessionId, playerName)).toBeTruthy();
            expect((chatService as any).getGameRoomHistory.calledWith(gameSessionId)).toBeTruthy();
            expect(socket.emit.calledWith(ChatEvents.NewMessage, [])).toBeFalsy();
        });

        it('should handle join when room does not exist', () => {
            // Préparation
            const params = { playerName };
            socket.data.roomId = gameSessionId;
            // Surcharger le stub pour indiquer que la salle n'existe pas
            (chatService as any).hasGameRoom.returns(false);

            // Action
            gateway.joinGameRoom(socket, params);

            // Vérification
            expect((chatService as any).joinGameRoom.calledWith(socket, gameSessionId, playerName)).toBeTruthy();
            expect(logger.log.calledWith(`Salles de chat actives: `)).toBeTruthy(); // La liste sera vide
        });
    });

    describe('leaveGameRoom', () => {
        it('should make socket leave game room', () => {
            // Préparation
            socket.data.gameSessionId = gameSessionId;

            // Action
            gateway.leaveGameRoom(socket);

            // Vérification
            expect((chatService as any).leaveGameRoom.calledWith(socket, gameSessionId)).toBeTruthy();
            expect(logger.log.called).toBeTruthy();
        });

        it('should do nothing when no game session ID', () => {
            // Action
            gateway.leaveGameRoom(socket);

            // Vérification
            expect((chatService as any).leaveGameRoom.called).toBeFalsy();
        });
    });

    describe('handleChatMessage', () => {
        it('should process and broadcast string message', async () => {
            // Préparation
            socket.data.gameSessionId = gameSessionId;

            // Action
            gateway.handleChatMessage(socket, messageContent);

            // Vérification
            expect((chatService as any).processMessage.calledWith(socket, messageContent)).toBeTruthy();
            expect(server.to.calledWith(gameSessionId)).toBeTruthy();

            // Attendons la résolution des promesses
            await Promise.resolve();
        });

        it('should process and broadcast object message', async () => {
            // Préparation
            socket.data.gameSessionId = gameSessionId;
            const messageObject = { content: messageContent, author: playerName };

            // Action
            gateway.handleChatMessage(socket, messageObject);

            // Vérification
            expect((chatService as any).processMessage.calledWith(socket, messageObject)).toBeTruthy();
            expect(server.to.calledWith(gameSessionId)).toBeTruthy();

            // Attendons la résolution des promesses
            await Promise.resolve();
        });

        it('should handle message with no game session ID', () => {
            // Action
            gateway.handleChatMessage(socket, messageContent);

            // Vérification
            expect(logger.warn.calledWith(`Message reçu de ${socketId} sans ID de salle valide`)).toBeTruthy();
            expect((chatService as any).processMessage.called).toBeFalsy();
        });

        it('should do nothing if processMessage returns null', () => {
            // Préparation
            socket.data.gameSessionId = gameSessionId;
            (chatService as any).processMessage.returns(null);

            // Action
            gateway.handleChatMessage(socket, messageContent);

            // Vérification
            expect(server.to.called).toBeFalsy();
        });
    });

    // Tests des méthodes privées via spying et mutation de prototype
    describe('private methods', () => {
        describe('broadcastMessage', () => {
            it('should check socket count and broadcast message', async () => {
                // Permettre l'accès à la méthode privée pour le test
                const broadcastMessage = async (roomId: string, message: ChatMessage) => {
                    return (gateway as any).broadcastMessage(roomId, message);
                };

                // Action
                await broadcastMessage(gameSessionId, testMessage);

                // Vérification
                expect(server.in.calledWith(gameSessionId)).toBeTruthy();
                expect(logger.log.called).toBeTruthy();
                expect(server.to.calledWith(gameSessionId)).toBeTruthy();
            });

            it('should warn if no sockets in room', async () => {
                // Préparation
                server.in = stub().returns({
                    allSockets: stub().resolves(new Set([]))
                });

                // Permettre l'accès à la méthode privée pour le test
                const broadcastMessage = async (roomId: string, message: ChatMessage) => {
                    return (gateway as any).broadcastMessage(roomId, message);
                };

                // Action
                await broadcastMessage(gameSessionId, testMessage);

                // Vérification
                expect(logger.warn.called).toBeTruthy();
            });
        });

        describe('emitTime', () => {
            it('should emit current time to all clients', () => {
                // Mock Date.toLocaleTimeString
                const originalToLocaleTimeString = Date.prototype.toLocaleTimeString;
                Date.prototype.toLocaleTimeString = jest.fn().mockReturnValue('12:34:56');

                // Permettre l'accès à la méthode privée pour le test
                const emitTime = () => {
                    return (gateway as any).emitTime();
                };

                // Action
                emitTime();

                // Vérification
                expect(server.emit.calledWith(ChatEvents.Clock, '12:34:56')).toBeTruthy();

                // Restaurer Date.prototype
                Date.prototype.toLocaleTimeString = originalToLocaleTimeString;
            });
        });
    });
});
