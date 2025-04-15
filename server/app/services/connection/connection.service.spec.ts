/* eslint-disable @typescript-eslint/no-explicit-any */
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { ConnectionService } from './connection.service';

jest.mock('@app-server/services/room-state/room-state.service');

describe('Connection service', () => {
    let connectionService: ConnectionService;
    let playerService: PlayerService;
    let roomServiceMock: jest.Mocked<RoomStateService>;
    let socketMock: Partial<Socket>;
    let gameplayService: jest.Mocked<GameplayService>;
    let serverMock: Partial<Server>;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ConnectionService,
                {
                    provide: PlayerService,
                    useValue: {
                        isPlayerOrganizer: jest.fn(),
                        removePlayer: jest.fn(),
                    },
                },
                {
                    provide: GameplayService,
                    useValue: {
                        handleDisconnect: jest.fn()
                    },
                },
                {
                    provide: RoomStateService,
                    useValue: {
                        getRoomInfo: jest.fn(),
                        isPlayerInRoom: jest.fn(),
                        getPlayer: jest.fn(),
                        deleteRoom: jest.fn(),
                        has: jest.fn(),
                        isRoomFull: jest.fn(),
                        isRoomLocked: jest.fn(),
                        deleteRoomCheck: jest.fn()
                    },
                },
            ],
        }).compile();
        connectionService = module.get(ConnectionService);
        roomServiceMock = module.get(RoomStateService);
        playerService = module.get(PlayerService);
        gameplayService = module.get(GameplayService);
        socketMock = { id: 'mock-socket-id', data: { roomId: 'mock-room-id' }, join: jest.fn(), leave: jest.fn() };
        serverMock = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn()
            })
        } as unknown as jest.Mocked<Server>;
    });

    it('should generate a room ID and join the room', () => {
        const roomId = 'mock-room-id';
        connectionService['generateAccessCode'] = jest.fn().mockReturnValue(roomId);
        const socketMock2 = { join: jest.fn() } as unknown as Socket;

        const result = connectionService.createRoom(socketMock2);

        expect(result).toBe(roomId);
        expect(socketMock2.join).toHaveBeenCalledWith(roomId);
    });

    it('should return error if room does not exist', () => {
        const roomId = 'mock-room-id';
        roomServiceMock.has.mockReturnValue(false);

        const result: JoinRoomResponse = connectionService.joinRoom(socketMock as Socket, roomId);

        expect(result.success).toBe(false);
        expect(result.error).toBe(`La salle ${roomId} que vous essayer de joindre n'existe pas. Veuillez réessayer.`);
    });

    it('should return error if room is full', () => {
        const roomId = 'mock-room-id';
        roomServiceMock.has.mockReturnValue(true);
        connectionService['isAccessCodeValid'] = jest.fn().mockReturnValue(true);
        roomServiceMock.isRoomFull.mockReturnValue(true);

        const result: JoinRoomResponse = connectionService.joinRoom(socketMock as Socket, roomId);

        expect(result.success).toBe(false);
        expect(result.error).toBe(`La salle ${roomId} que vous essayer de joindre est pleine. Veuillez réessayer ou choisir une autre salle.`);
    });

    it('should return error if room is locked', () => {
        const roomId = 'mock-room-id';
        roomServiceMock.has.mockReturnValue(true);
        connectionService['isAccessCodeValid'] = jest.fn().mockReturnValue(true);
        roomServiceMock.isRoomFull.mockReturnValue(false);
        roomServiceMock.isRoomLocked.mockReturnValue(true);

        const result: JoinRoomResponse = connectionService.joinRoom(socketMock as Socket, roomId);

        expect(result.success).toBe(false);
        expect(result.error).toBe(`La salle ${roomId} que vous essayer de joindre est barré. Veuillez choisir une autre salle.`);
    });

    describe('handleDisconnect', () => {
        it('should return false when roomId is not defined in socket data', () => {
            socketMock.data.roomId = undefined;
            const result = connectionService.handleDisconnect(socketMock as Socket, serverMock as Server);
            expect(result).toBeFalsy();
        });

        it('should return false when roomId is not valid', () => {
            socketMock.data.roomId = 'invalid-room';
            const isAccessCodeValidSpy = jest.spyOn(connectionService as any, 'isAccessCodeValid').mockReturnValue(false);

            const result = connectionService.handleDisconnect(socketMock as Socket, serverMock as Server);

            expect(result).toBeFalsy();
            expect(isAccessCodeValidSpy).toHaveBeenCalledWith('invalid-room');
            // Vérifier que ni getRoomInfo ni les autres méthodes ne sont appelées
            expect(roomServiceMock.getRoomInfo).not.toHaveBeenCalled();
        });
    });

    describe('preStartLeaveRoom', () => {
        it('should handle organizer disconnection correctly', () => {
            const roomId = 'test-room';
            socketMock.data.roomId = roomId;

            jest.spyOn(playerService, 'isPlayerOrganizer').mockReturnValue(true);
            jest.spyOn(playerService, 'removePlayer').mockReturnValue(true);
            jest.spyOn(roomServiceMock, 'getRoomInfo').mockReturnValue({
                getPlayerList: () => [],
            } as any);

            const result = (connectionService as any).preStartLeaveRoom(socketMock as Socket, roomId, serverMock as Server);

            expect(result).toBeTruthy();
            expect(socketMock.leave).toHaveBeenCalledWith(roomId);
            expect(socketMock.data.roomId).toBeNull();
            expect(serverMock.to).toHaveBeenCalledWith(roomId);
            expect(serverMock.to(roomId).emit).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, 'allPlayers');
            expect(playerService.removePlayer).toHaveBeenCalled();
            expect(roomServiceMock.deleteRoomCheck).toHaveBeenCalledWith(roomId);
        });

        it('should handle regular player disconnection correctly', () => {
            const roomId = 'test-room';
            socketMock.data.roomId = roomId;
            const playerList = ['player1', 'player2'];

            jest.spyOn(playerService, 'isPlayerOrganizer').mockReturnValue(false);
            jest.spyOn(playerService, 'removePlayer').mockReturnValue(true);
            jest.spyOn(roomServiceMock, 'getRoomInfo').mockReturnValue({
                getPlayerList: () => playerList,
            } as any);

            const result = (connectionService as any).preStartLeaveRoom(socketMock as Socket, roomId, serverMock as Server);

            expect(result).toBeTruthy();
            expect(socketMock.leave).toHaveBeenCalledWith(roomId);
            expect(socketMock.data.roomId).toBeNull();
            expect(serverMock.to).toHaveBeenCalledWith(roomId);
            expect(serverMock.to(roomId).emit).toHaveBeenCalledWith(SocketEvent.UpdatePlayersList, playerList);
            expect(playerService.removePlayer).toHaveBeenCalled();
            expect(roomServiceMock.deleteRoomCheck).toHaveBeenCalledWith(roomId);
        });

        it('should return false when player removal fails', () => {
            const roomId = 'test-room';
            jest.spyOn(playerService, 'removePlayer').mockReturnValue(false);

            const result = (connectionService as any).preStartLeaveRoom(socketMock as Socket, roomId, serverMock as Server);

            expect(result).toBeFalsy();
            expect(socketMock.leave).not.toHaveBeenCalled();
            expect(socketMock.data.roomId).not.toBeNull();
        });
    });

    it('should call preStartLeaveRoom if the room has not started', () => {
        connectionService['isAccessCodeValid'] = jest.fn().mockReturnValue(true);
        roomServiceMock.getRoomInfo.mockReturnValue({ isStarted: false } as any);
        const preStartLeaveRoomMock = jest.spyOn(connectionService, 'preStartLeaveRoom' as any);
        connectionService.handleDisconnect(socketMock as Socket, serverMock as Server);
        expect(preStartLeaveRoomMock).toHaveBeenCalledWith(socketMock, 'mock-room-id', serverMock);
    });

    it('should call gameplayService.handleDisconnect if the room has started', () => {
        connectionService['isAccessCodeValid'] = jest.fn().mockReturnValue(true);

        roomServiceMock.getRoomInfo.mockReturnValue({ isStarted: true } as any);
        connectionService.handleDisconnect(socketMock as Socket, serverMock as Server);
        expect(gameplayService.handleDisconnect).toHaveBeenCalledWith(socketMock, 'mock-room-id', serverMock);
    });

    it('should generate a unique access code not already in use', () => {
        roomServiceMock.has.mockReturnValueOnce(false);
        const code = connectionService['generateAccessCode']();
        expect(code).toMatch(/^\d{4}$/);
        expect(roomServiceMock.has).toHaveBeenCalledWith(code);
    });

    it('should return false if access code is invalid', () => {
        roomServiceMock.has.mockReturnValue(true);
        const result = connectionService['isAccessCodeValid']('12345');
        expect(result).toBe(false);
    });

    it('should return true if access code is valid', () => {
        roomServiceMock.has.mockReturnValue(true);
        const result = connectionService['isAccessCodeValid']('1234');
        expect(result).toBe(true);
    });

    it('should return false if player removal fails', () => {
        playerService.removePlayer = jest.fn().mockReturnValue(false);
        const result = connectionService['preStartLeaveRoom'](socketMock as Socket, 'roomid', serverMock as Server);
        expect(result).toBe(false);
        expect(playerService.removePlayer).toHaveBeenCalledWith(socketMock);
    });
});
