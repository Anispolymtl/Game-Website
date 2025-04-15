import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { Timer } from '@app-server/classes/timer/timer';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { GameMode } from '@common/enums';
import { GameInfo } from '@common/interfaces';
import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';
import { RoomStateService } from './room-state.service';

const ROOM_ID = '8888';
const WRONG_ROOM_ID = '9999';
const GAME_INFO_ID = 'game1';
const WRONG_SOCKET_ID = '555';

describe('RoomStateService', () => {
    let service: RoomStateService;
    let gameInfoServiceMock: GameInfoService;
    let mockServer: Server;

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

    it('should return true if the room exists', async () => {
        expect(service.has(ROOM_ID)).toBe(true);
    });

    it('should return false if the room does not exists', async () => {
        expect(service.has(WRONG_ROOM_ID)).toBe(false);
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

    it('should return false if the player is not in the room', async () => {
        expect(service.isPlayerInRoom(ROOM_ID, WRONG_SOCKET_ID)).toBe(false);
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

    describe('getPlayer', () => {
        it('should return the player from the room when player exists', async () => {
          const socketId = 'test-socket-123';
          const mockPlayer = {
            id: socketId,
            name: 'Test Player',
            isReady: true,
          };
          
          const mockRoomInfo = service.getRoomInfo(ROOM_ID);
          mockRoomInfo.getPlayer = jest.fn().mockReturnValue(mockPlayer);
          
          const result = service.getPlayer(socketId, ROOM_ID);
          
          expect(result).toEqual(mockPlayer);
          expect(mockRoomInfo.getPlayer).toHaveBeenCalledWith(socketId);
        });
        
        it('should return undefined when player does not exist', async () => {
          const nonExistentSocketId = 'non-existent-socket';
          
          const mockRoomInfo = service.getRoomInfo(ROOM_ID);
          mockRoomInfo.getPlayer = jest.fn().mockReturnValue(undefined);
          
          const result = service.getPlayer(nonExistentSocketId, ROOM_ID);
          
          expect(result).toBeUndefined();
          expect(mockRoomInfo.getPlayer).toHaveBeenCalledWith(nonExistentSocketId);
        });
        
        it('should throw an error when room does not exist', () => {
          const socketId = 'test-socket-123';
          
          jest.spyOn(service, 'getRoomInfo').mockImplementation(() => {
            throw new Error('Room not found');
          });
          
          expect(() => {
            service.getPlayer(socketId, WRONG_ROOM_ID);
          }).toThrow('Room not found');
          
          expect(service.getRoomInfo).toHaveBeenCalledWith(WRONG_ROOM_ID);
        });
      });

      describe('isRoomFull', () => {
        it('should return true when room is at maximum capacity', () => {
          const fullRoomId = 'full-room';
          const mockFullRoom = {
            players: {
              'player1': {},
              'player2': {},
              'player3': {},
              'player4': {},
            },
            maxPlayers: 4
          };
          
          service['roomInfos'] = {
            ...service['roomInfos'],
            [fullRoomId]: mockFullRoom as unknown as RoomInfo
          };
          
          const result = service.isRoomFull(fullRoomId);
          
          expect(result).toBe(true);
        });
        
        it('should return false when room has available spots', () => {
          const notFullRoomId = 'not-full-room';
          const mockNotFullRoom = {
            players: {
              'player1': {},
              'player2': {},
            },
            maxPlayers: 4
          };
          
          service['roomInfos'] = {
            ...service['roomInfos'],
            [notFullRoomId]: mockNotFullRoom as unknown as RoomInfo
          };
          
          const result = service.isRoomFull(notFullRoomId);
          
          expect(result).toBe(false);
        });
        
        it('should return false when room is empty', () => {
          const emptyRoomId = 'empty-room';
          const mockEmptyRoom = {
            players: {},
            maxPlayers: 4
          };
          
          service['roomInfos'] = {
            ...service['roomInfos'],
            [emptyRoomId]: mockEmptyRoom as unknown as RoomInfo
          };
          
          const result = service.isRoomFull(emptyRoomId);
          
          expect(result).toBe(false);
        });
        
        it('should handle edge case where maxPlayers is zero', () => {
          const edgeCaseRoomId = 'edge-case-room';
          const mockEdgeCaseRoom = {
            players: {},
            maxPlayers: 0
          };
          
          service['roomInfos'] = {
            ...service['roomInfos'],
            [edgeCaseRoomId]: mockEdgeCaseRoom as unknown as RoomInfo
          };
          
          const result = service.isRoomFull(edgeCaseRoomId);
          
          expect(result).toBe(true);
        });
      });

      describe('getPlayerList', () => {
        it('should return player list when room exists', () => {
          const mockPlayerList = [
            { id: 'player1', name: 'Player 1' },
            { id: 'player2', name: 'Player 2' }
          ];
          
          const mockRoomInfo = service.getRoomInfo(ROOM_ID);
          mockRoomInfo.getPlayerList = jest.fn().mockReturnValue(mockPlayerList);
          
          const result = service.getPlayerList(ROOM_ID);
          
          expect(result).toEqual(mockPlayerList);
          expect(mockRoomInfo.getPlayerList).toHaveBeenCalled();
        });
        
        it('should return empty array when room does not exist', () => {
          const result = service.getPlayerList(WRONG_ROOM_ID);
          expect(result).toEqual([]);
          
          expect(service.has(WRONG_ROOM_ID)).toBe(false);
        });
      });

});
