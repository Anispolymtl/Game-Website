import { ConnectionService } from '@app-server/services/connection/connection.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { Server } from 'socket.io';
import { ConnectionGateway } from './connection.gateway';

describe('ConnectionGateway', () => {
    let gateway: ConnectionGateway;
    let logger: SinonStubbedInstance<Logger>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;
    let connectionService: SinonStubbedInstance<ConnectionService>;
    let playerService: SinonStubbedInstance<PlayerService>;
    // let mockSocket: Partial<Socket>;
    let mockServer: Partial<Server>;

    beforeEach(async () => {
        logger = createStubInstance(Logger);
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);
        connectionService = createStubInstance<ConnectionService>(ConnectionService);
        playerService = createStubInstance<PlayerService>(PlayerService);

        // mockSocket = {
        //     id: 'test-socket-id',
        //     emit: jest.fn(),
        //     leave: jest.fn()
        // };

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
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    // describe('joinRoom', () => {
    //     it('should return success response when connection service succeeds', async () => {
    //         const accessCode = 'test-room';
    //         const successResponse: JoinRoomResponse = {
    //             success: true,
    //             roomId: accessCode,
    //             error: ''
    //         };
    //         const testPlayer = { ...emptyPlayer, id: 'test-socket-id' };

    //         connectionService.joinRoom.returns(successResponse);
    //         playerService.getPlayer.returns(testPlayer);

    //         const result = await gateway.joinRoom(mockSocket as Socket, accessCode);

    //         expect(result).toEqual(successResponse);
    //         expect(connectionService.joinRoom.calledOnce).toBeTruthy();
    //         expect(playerService.addNewPlayer.calledOnce).toBeTruthy();
    //     });

    //     it('should return error response when connection service fails', async () => {
    //         const accessCode = 'test-room';
    //         const failureResponse: JoinRoomResponse = {
    //             success: false,
    //             roomId: accessCode,
    //             error: 'Failed to join room'
    //         };

    //         connectionService.joinRoom.returns(failureResponse);

    //         const result = await gateway.joinRoom(mockSocket as Socket, accessCode);

    //         expect(result).toEqual(failureResponse);
    //         expect(connectionService.joinRoom.calledOnce).toBeTruthy();
    //         expect(playerService.addNewPlayer.called).toBeFalsy();
    //     });

    //     it('should handle exceptions', async () => {
    //         const accessCode = 'test-room';
    //         const errorMessage = 'Test error';
    //         connectionService.joinRoom.throws(new Error(errorMessage));

    //         const result = await gateway.joinRoom(mockSocket as Socket, accessCode);

    //         expect(result).toEqual({
    //             success: false,
    //             roomCode: accessCode,
    //             error: errorMessage
    //         });
    //     });
    // });

    // describe('leaveRoom', () => {
    //     it('should call connectionService.leaveRoom with correct parameters', () => {
    //         const accessCode = 'test-room';

    //         gateway.leaveRoom(mockSocket as Socket, accessCode);

    //         expect(connectionService.leaveRoom.calledWith(mockSocket, accessCode)).toBeTruthy();
    //         expect(mockSocket.leave).toHaveBeenCalledWith(accessCode);
    //     });

    //     it('should throw error when connectionService.leaveRoom throws', () => {
    //         const accessCode = 'test-room';
    //         connectionService.leaveRoom.throws(new Error('Test error'));

    //         expect(() => gateway.leaveRoom(mockSocket as Socket, accessCode)).toThrow();
    //     });
    // });

    // describe('handleAvatarSelected', () => {
    //     it('should call playerService.handleAvatarSelected with correct parameters', async () => {
    //         const player: Player = {
    //             ...emptyPlayer,
    //             id: 'test-player-id',
    //             roomId: 'test-room'
    //         };

    //         await gateway.handleAvatarSelected(mockSocket as Socket, player);

    //         expect(playerService.handleAvatarSelected.calledWith(mockSocket, player)).toBeTruthy();
    //         expect(playerService.getPlayerList.calledWith(player.roomId)).toBeTruthy();
    //     });
    // });

    // describe('validateCurrentPlayer', () => {
    //     it('should return player when validation succeeds', () => {
    //         const player: Player = {
    //             ...emptyPlayer,
    //             id: 'test-player-id',
    //             roomId: 'test-room'
    //         };
    //         playerService.validatePlayerInfo.returns({ success: true, roomId: player.roomId, error: '' });

    //         const result = gateway.validateCurrentPlayer(mockSocket as Socket, player);

    //         expect(result).toEqual(player);
    //         expect(playerService.validatePlayerInfo.calledWith(player)).toBeTruthy();
    //     });

    //     it('should throw error when validation fails', () => {
    //         const player: Player = {
    //             ...emptyPlayer,
    //             id: 'test-player-id',
    //             roomId: 'test-room'
    //         };
    //         playerService.validatePlayerInfo.throws(new Error());

    //         expect(() => gateway.validateCurrentPlayer(mockSocket as Socket, player)).toThrow('Error Validating the player.');
    //     });
    // });

    // describe('toggleRoomLock', () => {
    //     it('should call playerService.toggleRoomLock with correct roomId', () => {
    //         const roomId = 'test-room';
    //         playerService.toggleRoomLock.returns(true);

    //         gateway.toggleRoomLock(roomId);

    //         expect(playerService.toggleRoomLock.calledWith(roomId)).toBeTruthy();
    //     });

    //     it('should throw error when playerService.toggleRoomLock throws', () => {
    //         const roomId = 'test-room';
    //         playerService.toggleRoomLock.throws(new Error());

    //         expect(() => gateway.toggleRoomLock(roomId)).toThrow('Error while locking or unlocking the room.');
    //     });
    // });

    // describe('handleConnection', () => {
    //     it('should log client connection', () => {
    //         gateway.handleConnection(mockSocket as Socket);

    //         expect(logger.log.calledWith(`Client joined: ${mockSocket.id}`)).toBeTruthy();
    //     });
    // });

    // describe('handleDisconnect', () => {
    //     it('should call playerService.removePlayer with correct socket', () => {
    //         playerService.removePlayer.returns(true);

    //         gateway.handleDisconnect(mockSocket as Socket);

    //         expect(logger.log.calledWith(`Client disconnected: ${mockSocket.id}`)).toBeTruthy();
    //         expect(playerService.removePlayer.calledWith(mockSocket)).toBeTruthy();
    //     });
    // });
});