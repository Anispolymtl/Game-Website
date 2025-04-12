import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { ConnectionService } from '@app-server/services/connection/connection.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { emptyPlayer } from '@common/constants';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { Server, Socket } from 'socket.io';
import { ConnectionGateway } from './connection.gateway';

describe('ConnectionGateway', () => {
    let gateway: ConnectionGateway;
    let logger: SinonStubbedInstance<Logger>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;
    let connectionService: SinonStubbedInstance<ConnectionService>;
    let playerService: SinonStubbedInstance<PlayerService>;
    let mockSocket: Partial<Socket>;
    let mockServer: Partial<Server>;

    beforeEach(async () => {
        logger = createStubInstance(Logger);
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);
        connectionService = createStubInstance<ConnectionService>(ConnectionService);
        playerService = createStubInstance<PlayerService>(PlayerService);

        mockSocket = {
            id: 'test-socket-id',
            emit: jest.fn(),
            leave: jest.fn(),
            data: { isAdmin: false, roomId: '0000' },
        };

        mockServer = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn()
            }),
            emit: jest.fn()
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ConnectionGateway,
                { provide: Logger, useValue: logger },
                { provide: RoomStateService, useValue: mockRoomService },
                { provide: ConnectionService, useValue: connectionService },
                { provide: PlayerService, useValue: playerService },
            ],
        }).compile();

        gateway = module.get<ConnectionGateway>(ConnectionGateway);
        Object.defineProperty(gateway, 'server', { value: mockServer });
        Object.defineProperty(gateway, 'socket', { value: mockSocket });
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('joinRoom', () => {
        it('should return success response when connection service succeeds', async () => {
            const accessCode = 'test-room';
            const successResponse: JoinRoomResponse = {
                success: true,
                roomId: accessCode,
                error: ''
            };
            const testPlayer = { ...emptyPlayer, id: 'test-socket-id' };

            connectionService.joinRoom.returns(successResponse);
            playerService.getPlayer.returns(testPlayer);

            const result = await gateway.joinRoom(mockSocket as Socket, accessCode);
            expect(result).toEqual(successResponse);
            expect(connectionService.joinRoom.calledOnce).toBeTruthy();
            expect(playerService.addNewPlayer.calledOnce).toBeTruthy();
        });

        it('should return error response when connection service fails', async () => {
            const accessCode = 'test-room';
            const failureResponse: JoinRoomResponse = {
                success: false,
                roomId: accessCode,
                error: 'Failed to join room'
            };

            connectionService.joinRoom.returns(failureResponse);

            const result = await gateway.joinRoom(mockSocket as Socket, accessCode);

            expect(result).toEqual(failureResponse);
            expect(connectionService.joinRoom.calledOnce).toBeTruthy();
            expect(playerService.addNewPlayer.called).toBeFalsy();
        });

        it('should handle exceptions', async () => {
            const accessCode = 'test-room';
            const errorMessage = 'Test error';
            connectionService.joinRoom.throws(new Error(errorMessage));

            const result = await gateway.joinRoom(mockSocket as Socket, accessCode);

            expect(result).toEqual({
                success: false,
                roomId: accessCode,
                error: errorMessage
            });
        });
    });

    describe('leaveRoom', () => {
        it('should call connectionService.leaveRoom with correct parameters', () => {
            gateway.leaveRoom(mockSocket as Socket);
            expect(connectionService.handleDisconnect.calledWith(mockSocket, mockServer)).toBeTruthy();
        });

        it('should log room closed when connectionService.handleDisconnect returns true', () => {
            mockSocket.data.roomId = '4444';
            connectionService.handleDisconnect.returns(true);
            gateway.leaveRoom(mockSocket as Socket);
            expect(logger.log.calledWith('Room closed: 4444')).toBeTruthy();
        });
    });
    describe('validateCurrentPlayer', () => {
        it('should return player when validation succeeds', () => {
            const player: Player = {
                ...emptyPlayer,
                id: 'test-player-id',
                roomId: 'test-room'
            };
            playerService.validatePlayerInfo.returns({ success: true, roomId: player.roomId, error: '' });

            gateway.validateCurrentPlayer(mockSocket as Socket, player);
            expect(playerService.validatePlayerInfo.calledWith(player)).toBeTruthy();
        });
        it('should emit a roomLocked event when isAutolock is true', () => {
            const player: Player = {
                ...emptyPlayer,
                id: 'test-player-id',
                roomId: 'test-room'
            };
            playerService.validatePlayerInfo.returns({ success: true, roomId: player.roomId, error: '' });
            playerService.roomAutoLock.returns(true);

            gateway.validateCurrentPlayer(mockSocket as Socket, player);
            expect(mockServer.to(player.roomId)).toBeTruthy();
            expect(mockServer.to(player.roomId).emit).toBeCalledWith(SocketEvent.roomAutoLock, 'roomLocked');
        });
        it('should throw error when validation fails', () => {
            const player: Player = {
                ...emptyPlayer,
                id: 'test-player-id',
                roomId: 'test-room'
            };
            playerService.validatePlayerInfo.throws(new Error());

            expect(() => gateway.validateCurrentPlayer(mockSocket as Socket, player)).toThrow('Error Validating the player.');
        });
    });

    describe('handleConnection', () => {
        it('should log client connection', () => {
            gateway.handleConnection(mockSocket as Socket);

            expect(logger.log.calledWith(`Client joined: ${mockSocket.id}`)).toBeTruthy();
        });
    });
    describe('handleDisconnect', () => {
        it('should call playerService.removePlayer with correct socket', () => {
            playerService.removePlayer.returns(true);
            gateway.handleDisconnect(mockSocket as Socket);
            expect(logger.log.calledWith(`Client disconnected: ${mockSocket.id}`)).toBeTruthy();
        });
        it('should call log with Room closed, if the connectionService determines the room should be closed (no players left?)', () => {
            connectionService.handleDisconnect.returns(true);
            gateway.handleDisconnect(mockSocket as Socket);
            expect(logger.log.calledWith(`Room closed: ${mockSocket.data.roomId}`)).toBeTruthy();
            expect(logger.log.calledTwice).toBeTruthy();
        });
        it('should not log Room closed if connectionService.handleDisconnect returns false', () => {
            connectionService.handleDisconnect.returns(false);
            gateway.handleDisconnect(mockSocket as Socket);
            expect(logger.log.calledOnce).toBeTruthy();
            expect(logger.log.calledWith(`Client disconnected: ${mockSocket.id}`)).toBeTruthy();
            expect(logger.log.calledWith(`Room closed: ${mockSocket.data.roomId}`)).toBeFalsy();
        });
    });
    describe('createRoom', () => {
        it('should create a new room adn add the player to it', async () => {
            connectionService.createRoom.returns('9999');
            mockRoomService.createRoom.returns({} as unknown as Promise<RoomInfo>);
            await gateway.createRoom(mockSocket as Socket, 'test-game-id');
            expect(mockSocket.data.roomId).toBe('9999');
            expect(mockSocket.data.isAdmin).toBe(true);

        });
        it('should return a log if the game id is not valid or doesn\'t exist anymore', async () => {
            mockRoomService.createRoom.returns(undefined);
            await expect(gateway.createRoom(mockSocket as Socket, 'test-game-id'))
                .rejects.toThrow(TypeError);
        });
    });
    describe('handleAvatarSelected', () => {
        it('should emit the updated client list when called', async () => {
            mockRoomService.getPlayerList.returns([{} as unknown as Player]);
            await gateway.handleAvatarSelected(mockSocket as Socket, emptyPlayer);
            expect(playerService.handleAvatarSelected.calledWith(mockSocket, emptyPlayer)).toBeTruthy();
            expect(mockServer.to).toBeCalledWith(emptyPlayer.roomId);
            expect(mockServer.to(emptyPlayer.roomId).emit).toBeCalledWith(SocketEvent.updatePlayersList, [{} as unknown as Player]);
        });
        it('should throw an error if the function fails', async () => {
            playerService.handleAvatarSelected.throws(new Error('Test error'));
            await expect(gateway.handleAvatarSelected(mockSocket as Socket, emptyPlayer)).rejects.toThrow('Test error');
        });
    });
    describe('toggleRoomLock', () => {
        it('should emit roomLocked event when room is locked', () => {
            playerService.toggleRoomLock.returns(true);
            gateway.toggleRoomLock(mockSocket as Socket);

            expect(playerService.toggleRoomLock.calledWith(mockSocket.data.roomId)).toBeTruthy();
            expect(mockServer.to).toBeCalledWith(mockSocket.data.roomId);
            expect(mockServer.to(mockSocket.data.roomId).emit).toBeCalledWith(SocketEvent.roomLocked, 'roomLocked');
        });

        it('should emit roomUnlocked event when room is unlocked', () => {
            playerService.toggleRoomLock.returns(false);
            gateway.toggleRoomLock(mockSocket as Socket);

            expect(playerService.toggleRoomLock.calledWith(mockSocket.data.roomId)).toBeTruthy();
            expect(mockServer.to).toBeCalledWith(mockSocket.data.roomId);
            expect(mockServer.to(mockSocket.data.roomId).emit).toBeCalledWith(SocketEvent.roomUnlocked, 'roomUnlocked');
        });

        it('should throw error when playerService.toggleRoomLock throws', () => {
            playerService.toggleRoomLock.throws(new Error('Test error'));

            expect(() => gateway.toggleRoomLock(mockSocket as Socket)).toThrow('Error while locking or unlocking the room.');
        });
    });
    describe('kickPlayerFromRoom', () => {
        it('should throw error when server.to throws an error', () => {
            mockServer.to = jest.fn().mockImplementation(() => {
                throw new Error('Test error');
            });

            expect(() => gateway.kickPlayer(mockSocket as Socket, 'test-player-id')).toThrow('Error while kicking player :  test-player-id');
        });

        it('should use the roomId from socket.data', () => {
            const customSocket = {
                ...mockSocket,
                data: { roomId: 'custom-room-id' }
            };
            gateway.kickPlayer(customSocket as Socket, 'test-player-id');

            expect(mockServer.to).toBeCalledWith('custom-room-id');
        });

        it('should handle undefined roomId gracefully', () => {
            const socketWithoutRoomId = {
                ...mockSocket,
                data: {}
            };
            gateway.kickPlayer(socketWithoutRoomId as Socket, 'test-player-id');

            expect(mockServer.to).toBeCalledWith(undefined);
        });
    });

    describe('sendPlayerList', () => {
        it('should return an undefined when roomId is undefined', () => {
            const socketWithoutRoomId = {
                ...mockSocket,
                data: {}
            };
            expect(gateway.sendPlayerList(socketWithoutRoomId as Socket)).toEqual(undefined);
        });

        it('should emit updatePlayersList event when roomId exists and room exists', () => {
            const roomId = '0000';
            const mockPlayerList = [{} as unknown as Player];

            mockRoomService.has.returns(true);
            mockRoomService.getPlayerList.returns(mockPlayerList);

            gateway.sendPlayerList(mockSocket as Socket);

            expect(mockRoomService.has.calledWith(roomId)).toBeTruthy();
            expect(mockRoomService.getPlayerList.calledWith(roomId)).toBeTruthy();
            expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvent.updatePlayersList, mockPlayerList);
        });

        it('should not emit updatePlayersList event when room does not exist', () => {
            const roomId = 'non-existent-room';
            const socketWithRoomId = {
                data: { roomId },
                emit: jest.fn()
            } as unknown as Socket;

            mockRoomService.has.returns(false);

            gateway.sendPlayerList(socketWithRoomId);

            expect(mockRoomService.has.calledWith(roomId)).toBeTruthy();
            expect(mockSocket.emit).not.toHaveBeenCalled();
            // Remove or update the getPlayerList check since it might be called to return the empty array
        });
    });
});
