import { Test, TestingModule } from '@nestjs/testing';
import { RoomStateService } from './room-state.service';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { GameInfo, Player } from '@common/interfaces';
import { DiceOption, GameMode } from '@common/constants';
import { Server } from 'socket.io';
import { Timer } from '@app-server/classes/timer/timer';
import { RoomInfo } from '@app-server/classes/room-info/roomInfo';

const ROOM_ID = '8888';
const WRONG_ROOM_ID = '9999';
const GAME_INFO_ID = 'game1';
const SOCKET_ID = '777';
const WRONG_SOCKET_ID = '555';

describe('RoomStateService', () => {
    let service: RoomStateService;
    let gameInfoServiceMock: GameInfoService;
    let mockServer: Server;

    const mockPlayer: Player = {
        id: '135',
        name: 'Player 1',
        avatar: 1,
        score: 0,
        roomId: '123',
        isOrganizer: false,
        isVirtual: false,
        isReady: true,
        isPlaying: true,
        isActive: true,
        isWinner: false,
        attributes: {
            attack: 10,
            defense: 5,
            speed: 6,
            health: 4,
            maxHealth: 8,
            movement: 5,
            action: 4,
            evade: 3,
            d4: DiceOption.ATTACK,
            d6: DiceOption.DEFENSE,
        },
        inventory: [],
    };

    beforeEach(async () => {
        mockServer = new Server();
        gameInfoServiceMock = {
            getGameInfoById: jest.fn().mockResolvedValue({
                id: '800',
                name: 'Test Game',
                description: 'A test game',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'MEDIUM',
                board: [[]],
            } as GameInfo),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            gameInfoModel: jest.fn() as any,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            validationService: { validateGame: jest.fn().mockReturnValue([]) } as any,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            previewService: { deleteImage: jest.fn() } as any,
            isNameTaken: jest.fn().mockResolvedValue(false),
        } as unknown as GameInfoService;

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as Server;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomStateService,
                { provide: GameInfoService, useValue: gameInfoServiceMock },
            ],
        }).compile();

        service = module.get<RoomStateService>(RoomStateService);
        await service.createRoom(GAME_INFO_ID, mockServer, ROOM_ID);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    it('should create a room and store it in roomInfos', async () => {
        const gameInfoId = 'game1';
        const roomId = '1212';

        await service.createRoom(gameInfoId, mockServer, roomId);

        expect(gameInfoServiceMock.getGameInfoById).toHaveBeenCalledWith(gameInfoId);
        const roomInfo = service.getRoomInfo(roomId);
        expect(roomInfo).toBeDefined();
        expect(roomInfo.playerCount).toEqual(0);
        expect(roomInfo.boardSize).toBe('MEDIUM');
    });

    it('should delete a room', async () => {
        const gameInfoId = 'game1';
        const roomId = '1212';

        await service.createRoom(gameInfoId, mockServer, roomId);
        expect(service.has(roomId)).toBe(true);

        service.deleteRoom(roomId);
        expect(service.has(roomId)).toBe(false);
    });

    it('should throw error if room does not exist when joining', () => {
        const player = mockPlayer;

        expect(() => service.joinRoom(WRONG_ROOM_ID, SOCKET_ID, player)).toThrowError('Room does not exist');
    });

    it('should join a room and set player', async () => {
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        const roomInfo = service.getRoomInfo(ROOM_ID);
        expect(roomInfo.playerCount).toBe(1);
        expect(roomInfo.getPlayer(SOCKET_ID)).toEqual(mockPlayer);
    });

    it('should throw error if room is full', async () => {
        const player = mockPlayer;

        service.getRoomInfo(ROOM_ID).maxPlayers = 1;
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        expect(() => service.joinRoom(ROOM_ID, WRONG_SOCKET_ID, player)).toThrowError('Room is full');
    });

    it('should get player attributes', async () => {
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        const playerAttributes = service.getPlayerAttributes(SOCKET_ID, ROOM_ID);
        expect(playerAttributes).toEqual(mockPlayer.attributes);
    });

    it('should get the player', async () => {
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        const playerFetched = service.getPlayer(SOCKET_ID, ROOM_ID);
        expect(playerFetched).toEqual(mockPlayer);
    });

    it('should return true if the room exists', async () => {
        expect(service.has(ROOM_ID)).toBe(true);
    });

    it('should return false if the room does not exists', async () => {
        expect(service.has(WRONG_ROOM_ID)).toBe(false);
    });

    it('should return true if the room does not exist', async () => {
        expect(service.isRoomEmpty('nonexistent-room')).toBe(true);
    });

    it('should return true if the room is full', async () => {
        const roomInfo = service.getRoomInfo(ROOM_ID);
        roomInfo.maxPlayers = 1;
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        expect(service.isRoomFull(ROOM_ID)).toBe(true);
    });

    it('should return false if the room is not full', async () => {
        const roomInfo = service.getRoomInfo(ROOM_ID);
        roomInfo.maxPlayers = 2;
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        expect(service.isRoomFull(ROOM_ID)).toBe(false);
    });

    it('should return true if the room is empty', async () => {
        expect(service.isRoomEmpty(ROOM_ID)).toBe(true);
    });

    it('should return false if the room has players', async () => {
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        expect(service.isRoomEmpty(ROOM_ID)).toBe(false);
    });

    it('should return true if the room is locked', async () => {
        const roomInfo = service.getRoomInfo(ROOM_ID);
        roomInfo.isLocked = true;

        expect(service.isRoomLocked(ROOM_ID)).toBe(true);
    });

    it('should return false if the room is not locked', async () => {
        const roomInfo = service.getRoomInfo(ROOM_ID);
        roomInfo.isLocked = false;

        expect(service.isRoomLocked(ROOM_ID)).toBe(false);
    });

    it('should return true if the player is in the room', async () => {
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        expect(service.isPlayerInRoom(ROOM_ID, SOCKET_ID)).toBe(true);
    });

    it('should return false if the player is not in the room', async () => {
        expect(service.isPlayerInRoom(ROOM_ID, WRONG_SOCKET_ID)).toBe(false);
    });

    it('should return the list of players in the room', async () => {
        service.joinRoom(ROOM_ID, SOCKET_ID, mockPlayer);

        const playerList = service.getPlayerList(ROOM_ID);
        expect(playerList).toHaveLength(1);
        expect(playerList[0]).toEqual(mockPlayer);
    });

    it('should return an empty list if the room does not exist', async () => {
        const playerList = service.getPlayerList(WRONG_ROOM_ID);
        expect(playerList).toEqual([]);
    });

    it('should delete a room if conditions are met', () => {
        const timerMock = { shutDown: jest.fn() };
        const roomInfoMock = {
          isPreStartEmpty: jest.fn().mockReturnValue(true),
          isPostStartEmpty: jest.fn().mockReturnValue(false),
          timer: timerMock,
          players: {},
          playerCount: 0,
        } as unknown as RoomInfo;
      
        service['roomInfos'] = { [ROOM_ID]: roomInfoMock };
        const deleteRoomSpy = jest.spyOn(service, 'deleteRoom');
        const result = service.deleteRoomCheck(ROOM_ID);
      
        expect(result).toBe(true);
        expect(deleteRoomSpy).toHaveBeenCalledTimes(1);
        expect(timerMock.shutDown).toHaveBeenCalledTimes(1);
      });

    it('should not delete a room if conditions are not met', async () => {
        const deleteRoomSpy = jest.spyOn(service, 'deleteRoom');
        const roomInfoMock = {
            isPreStartEmpty: jest.fn().mockReturnValue(false),
            isPostStartEmpty: jest.fn().mockReturnValue(false),
            deleteRoom: jest.fn(),
            getRoomInfo: jest.fn(),
            timer: new Timer(new Server, ROOM_ID),
        };
    
        service.getRoomInfo = jest.fn().mockReturnValue(roomInfoMock);
        const result = service.deleteRoomCheck(ROOM_ID);
    
        expect(result).toBe(false);
        expect(deleteRoomSpy).toHaveBeenCalledTimes(0);
    });
    
});