import { RoomInfo } from '@app-server/classes/roomInfo';
import { PlayerService } from '../player/player.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { Server, Socket } from 'socket.io';
import { Test, TestingModule } from '@nestjs/testing';
import { emptyPlayer, MIN_ROOM_PLAYERS } from '@common/constants';
import { ConnectionService } from './connection.service';
import { GameplayService } from '../gameplay/gameplay.service';

jest.mock('@app-server/services/room-state/room-state.service');

describe('Connection service', () => {
    let connectionService: ConnectionService;
    let playerService: PlayerService;
    let roomServiceMock: jest.Mocked<RoomStateService>;
    let socketMock: Partial<Socket>;
    let gameplayService: jest.Mocked<GameplayService>;
    let serverMock: Partial<Server>;

    const playerMock: Player = {
        id: '',
        roomId: 'mock-room-id',
        name: 'player1',
        avatar: 1,
        isOrganizer: false,
        isReady: false,
    } as unknown as jest.Mocked<Player>;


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
        playerService = module.get(PlayerService)
        gameplayService = module.get(GameplayService);
        socketMock = { id: 'mock-socket-id', data: { roomId: 'mock-room-id' }, join: jest.fn() };
        serverMock = {};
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

    // it('should allow joining room if room is valid', () => {
    //     const roomId = 'mock-room-id';
    //     roomServiceMock.has.mockReturnValue(true);
    //     roomServiceMock.isRoomFull.mockReturnValue(false);
    //     roomServiceMock.isRoomLocked.mockReturnValue(false);

    //     const result: JoinRoomResponse = connectionService.joinRoom(socketMock as Socket, roomId);

    //     expect(socketMock.join).toHaveBeenCalledWith(roomId);
    //     expect(result.success).toBe(true);
    //     expect(result.roomId).toBe(roomId);
    //     expect(result.error).toBe('');
    // });
    it('should return false if roomId is not defined', () => {
        socketMock.data.roomId = '';
        const result = connectionService.handleDisconnect(socketMock as Socket, serverMock as Server);
        expect(result).toBe(false);
    });

    it('should return false if roomId is not valid', () => {
        connectionService['isAccessCodeValid'] = jest.fn().mockReturnValue(false);
        const result = connectionService.handleDisconnect(socketMock as Socket, serverMock as Server);
        expect(result).toBe(false);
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
    
    
});