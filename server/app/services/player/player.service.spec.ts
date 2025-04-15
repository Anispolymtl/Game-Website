import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { emptyPlayer, MIN_ROOM_PLAYERS } from '@common/constants';
import { Player } from '@common/interfaces';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';
import { PlayerService } from './player.service';

jest.mock('@app-server/services/room-state/room-state.service');

describe('PlayerService', () => {
    let playerService: PlayerService;
    let roomServiceMock: jest.Mocked<RoomStateService>;
    let socketMock: Partial<Socket>;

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
                PlayerService,
                {
                    provide: RoomStateService,
                    useValue: {
                        getRoomInfo: jest.fn(),
                        isPlayerInRoom: jest.fn(),
                        getPlayer: jest.fn(),
                        deleteRoom: jest.fn(),
                        getPlayerData: jest.fn(),
                        isFull: jest.fn(),
                    },
                },
            ],
        }).compile();

        roomServiceMock = module.get(RoomStateService);
        playerService = new PlayerService(roomServiceMock);
        socketMock = { id: 'mock-socket-id', data: { roomId: 'mock-room-id' } };
    });

    it('should add a new player to the room', () => {
        const roomInfoMock = {
            setPlayer: jest.fn(),
            getRoomInfo: jest.fn().mockReturnValue({
                setPlayer: jest.fn(),
                playerCount: 1,
            }),
        } as unknown as jest.Mocked<RoomInfo>;

        const socketMock2: Partial<Socket> = {
            id: 'mock-socket-id',
            data: {
                roomId: 'mock-room-id',
                isAdmin: true,
            },
        };

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        playerService.addNewPlayer(socketMock2 as Socket, playerMock, 'mock-room-id');
        expect(roomInfoMock.setPlayer).toHaveBeenCalledWith(socketMock2.id, {
            ...playerMock,
            id: socketMock2.id,
            roomId: 'mock-room-id',
            isOrganizer: true,
        });
    });

    it('should not add a player if they are already in the room', () => {
        const player: Player = {
            id: '',
            roomId: 'mock-room-id',
            name: 'player1',
            avatar: 1,
            isOrganizer: false,
            isReady: false,
        } as unknown as jest.Mocked<Player>;

        roomServiceMock.isPlayerInRoom.mockReturnValue(true);
        playerService.addNewPlayer(socketMock as Socket, player, 'mock-room-id');
        expect(roomServiceMock.getRoomInfo).not.toHaveBeenCalled();
    });

    it('should return false if playerId is not provided', () => {
        const result = playerService.isPlayerOrganizer('mock-room-id', '');
        expect(result).toBe(false);
    });

    it('should return true if player is the organizer', () => {
        const playerMock2: Player = {
            id: 'mock-player-id',
            roomId: 'mock-room-id',
            name: 'player1',
            avatar: 1,
            isOrganizer: true,
            isReady: false,
        } as unknown as jest.Mocked<Player>;

        roomServiceMock.getPlayer.mockReturnValue(playerMock2);

        const result = playerService.isPlayerOrganizer('mock-room-id', 'mock-player-id');
        expect(result).toBe(true);
    });

    it('should return false if player is not the organizer', () => {
        roomServiceMock.getPlayer.mockReturnValue(playerMock);

        const result = playerService.isPlayerOrganizer('mock-room-id', 'mock-player-id');
        expect(result).toBe(false);
    });

    it('should remove a player and delete the room if it is empty', () => {
        const playerId = 'mock-socket-id';
        const roomId = 'mock-room-id';

        const roomInfoMock = {
            removePlayer: jest.fn().mockReturnValue(true),
            playerCount: 0,
        } as unknown as jest.Mocked<RoomInfo>;
        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        const result = playerService.removePlayer(socketMock as Socket);

        expect(roomInfoMock.removePlayer).toHaveBeenCalledWith(playerId);
        expect(roomServiceMock.deleteRoom).toHaveBeenCalledWith(roomId);
        expect(result).toBe(true);
    });

    it('should not delete the room if there are still players left', () => {
        const playerId = 'mock-socket-id';
        const roomInfoMock = {
            removePlayer: jest.fn().mockReturnValue(true),
            playerCount: 1,
        } as unknown as jest.Mocked<RoomInfo>;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);

        const result = playerService.removePlayer(socketMock as Socket);

        expect(roomInfoMock.removePlayer).toHaveBeenCalledWith(playerId);
        expect(roomServiceMock.deleteRoom).not.toHaveBeenCalled();
        expect(result).toBe(true);
    });

    it('should update a player successfully', () => {
        const playerId = 'mock-socket-id';
        const roomId = 'mock-room-id';
        const playerUpdate: Partial<Player> = { isReady: true, avatar: 2 };

        const roomInfoMock = {
            getPlayerData: jest.fn().mockReturnValue({ player: { id: playerId, roomId, name: 'player1', isReady: false, avatar: 1 } }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);

        const updatedPlayer = playerService.updatePlayer(playerUpdate, playerId, roomId);

        expect(roomInfoMock.getPlayerData).toHaveBeenCalledWith(playerId);
        expect(updatedPlayer).toEqual({ id: playerId, roomId, name: 'player1', isReady: true, avatar: 2 });
    });

    it('should return null if the room does not exist', () => {
        const playerId = 'mock-socket-id';
        const roomId = 'non-existent-room-id';
        const playerUpdate: Partial<Player> = { isReady: true };

        roomServiceMock.getRoomInfo.mockReturnValue(undefined);

        const updatedPlayer = playerService.updatePlayer(playerUpdate, playerId, roomId);
        expect(updatedPlayer).toBeNull();
    });

    it('should return null if the player does not exist in the room', () => {
        const playerId = 'mock-socket-id';
        const roomId = 'mock-room-id';
        const playerUpdate: Partial<Player> = { isReady: true };

        const roomInfoMock = {
            getPlayerData: jest.fn().mockReturnValue(null),
        } as unknown as jest.Mocked<RoomInfo>;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);

        const updatedPlayer = playerService.updatePlayer(playerUpdate, playerId, roomId);
        expect(updatedPlayer).toBeNull();
    });

    it('should lock the room if it is full', () => {
        const roomInfoMock = {
            isFull: jest.fn().mockReturnValue(true),
            isLocked: false,
        } as unknown as jest.Mocked<RoomInfo>;
        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        const isLocked = playerService.roomAutoLock('mock-room-id');
        expect(roomInfoMock.isFull).toHaveBeenCalled();
        expect(roomInfoMock.isLocked).toBe(true);
        expect(isLocked).toBe(true);
    });

    it('should not lock the room if it is not full', () => {
        const roomInfoMock = {
            isFull: jest.fn().mockReturnValue(false),
            isLocked: false,
        } as unknown as jest.Mocked<RoomInfo>;
        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        const isLocked = playerService.roomAutoLock('mock-room-id');
        expect(roomInfoMock.isFull).toHaveBeenCalled();
        expect(roomInfoMock.isLocked).toBe(false);
        expect(isLocked).toBe(false);
    });

    it('should return null if the room does not exist', () => {
        roomServiceMock.getRoomInfo.mockReturnValue(undefined);
        const isLocked = playerService.roomAutoLock('non-existent-room-id');
        expect(isLocked).toBeNull();
    });

    it('should toggle room lock if the room has enough players', () => {
        const roomInfoMock = {
            isFull: jest.fn().mockReturnValue(true),
            playerCount: (MIN_ROOM_PLAYERS + 1),
            isLocked: false,
        } as unknown as jest.Mocked<RoomInfo>;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        const newLockState = playerService.toggleRoomLock('mock-room-id');

        expect(roomInfoMock.isLocked).toBe(true);
        expect(newLockState).toBe(true);
    });

    it('should return null if the room does not exist', () => {
        roomServiceMock.getRoomInfo.mockReturnValue(undefined);
        const newLockState = playerService.toggleRoomLock('non-existent-room-id');
        expect(newLockState).toBeNull();
    });

    it('should return the player if the player exists in the room', () => {
        const playerId = 'mock-player-id';
        const roomId = 'mock-room-id';

        const playerMock3: Player =
            {
                id: playerId,
                roomId, name: 'player1',
                avatar: 1,
                isOrganizer: false,
                isReady: false
            } as unknown as jest.Mocked<Player>;
        const roomInfoMock = {
            getPlayer: jest.fn().mockReturnValue(playerMock3),
        } as unknown as jest.Mocked<RoomInfo>;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        const result = playerService.getPlayer(playerId, roomId);
        expect(result).toBe(playerMock3);
    });

    it('should return emptyPlayer if the room does not exist', () => {
        const playerId = 'mock-player-id';
        const roomId = 'non-existent-room-id';

        roomServiceMock.getRoomInfo.mockReturnValue(undefined);
        const result = playerService.getPlayer(playerId, roomId);
        expect(result).toBe(emptyPlayer);
    });

    it('should return an error if the room does not exist', () => {
        const currentPlayer = { id: 'player-id', roomId: 'mock-room-id', name: 'player1' } as unknown as jest.Mocked<Player>;
        roomServiceMock.getRoomInfo.mockReturnValue(null);
        const result = playerService.validatePlayerInfo(currentPlayer);
        expect(result.success).toBe(false);
        expect(result.error).toBe(`La salle ${currentPlayer.roomId} n'existe plus. Veuillez vous reconnecter.`);
    });

    // it('should return an error if the room is locked and has enough players', () => {
    //     const currentPlayer = { id: 'player-id', roomId: 'mock-room-id', name: 'player1' } as unknown as jest.Mocked<Player>;
    //     const roomInfoMock = {
    //         isLocked: true,
    //         hasMinPlayers: jest.fn().mockReturnValue(true),
    //         getPlayerList: jest.fn().mockReturnValue([]),
    //     } as unknown as RoomInfo;
    //     roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
    //     const result = playerService.validatePlayerInfo(currentPlayer);
    //     expect(result.success).toBe(false);
    //     expect(result.error).toBe(`La salle ${currentPlayer.roomId} a été vérouillée. Veuillez réessayer ou retourner au menu.`);
    // });

    it('should generate a new name if the name is already taken', () => {
        const currentPlayer = { id: 'player-id', roomId: 'mock-room-id', name: 'player1' } as unknown as jest.Mocked<Player>;
        const roomInfoMock = {
            getPlayerList: jest.fn().mockReturnValue([{ id: 'another-id', name: 'player1' }]),
            isLocked: false,
            hasMinPlayers: jest.fn().mockReturnValue(true),
            getPlayerData: jest.fn(),
        } as unknown as RoomInfo;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        const result = playerService.validatePlayerInfo(currentPlayer);
        expect(result.success).toBe(true);
        expect(result.error).toBe(`La salle ${currentPlayer.roomId} contient déja ce nom. Votre nom sera player1-2.`);
    });

    it('should allow the player to join with their name if it is unique', () => {
        const currentPlayer = { id: 'player-id', roomId: 'mock-room-id', name: 'player1' } as unknown as jest.Mocked<Player>;
        const roomInfoMock = {
            getPlayerList: jest.fn().mockReturnValue([{ id: 'another-id', name: 'player2' }]),
            isLocked: false,
            hasMinPlayers: jest.fn().mockReturnValue(true),
            getPlayerData: jest.fn(),
        } as unknown as RoomInfo;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);

        const result = playerService.validatePlayerInfo(currentPlayer);
        expect(result.success).toBe(true);
        expect(result.error).toBe('');
    });

    it('should generate a unique name with an incremented number if multiple players have similar names', () => {
        const currentPlayer = { id: 'player-id', roomId: 'mock-room-id', name: 'player1' } as unknown as jest.Mocked<Player>;
        const roomInfoMock = {
            getPlayerList: jest.fn().mockReturnValue([
                { id: 'existing-id-1', name: 'player1' },
                { id: 'existing-id-2', name: 'player1-2' }
            ]),
            isLocked: false,
            hasMinPlayers: jest.fn().mockReturnValue(true),
            getPlayerData: jest.fn(),
        } as unknown as RoomInfo;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        const result = playerService.validatePlayerInfo(currentPlayer);
        expect(result.success).toBe(true);
        expect(result.error).toBe(`La salle ${currentPlayer.roomId} contient déja ce nom. Votre nom sera player1-3.`);
    });

    describe('handleAvatarSelected', () => {
        let socketMock3: Partial<Socket>;
        let playerMock4: Player;
        let roomInfoMock: jest.Mocked<RoomInfo>;

        beforeEach(() => {
            socketMock3 = { id: 'player-id' };
            playerMock4 = { id: 'player-id', roomId: 'mock-room-id', avatar: 2 } as Player;

            roomInfoMock = {
                getPlayer: jest.fn(),
                getPlayerList: jest.fn(),
            } as unknown as jest.Mocked<RoomInfo>;

            roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);
        });

        it('should return false if the room does not exist', async () => {
            roomServiceMock.getRoomInfo.mockReturnValue(null);

            const result = await playerService.handleAvatarSelected(socketMock3 as Socket, playerMock4);

            expect(result).toBe(false);
        });

        it('should return false if the player does not exist in the room', async () => {
            roomInfoMock.getPlayer.mockReturnValue(null);

            const result = await playerService.handleAvatarSelected(socketMock3 as Socket, playerMock4);

            expect(result).toBe(false);
        });

        it('should return true if the avatar is already used by another player', async () => {
            roomInfoMock.getPlayer.mockReturnValue(playerMock4);
            roomInfoMock.getPlayerList.mockReturnValue([
                { id: 'other-player', avatar: 2 },
            ] as Player[]);

            const result = await playerService.handleAvatarSelected(socketMock as Socket, playerMock4);

            expect(result).toBe(true);
        });

        it('should return false and update avatar if it is available', async () => {
            roomInfoMock.getPlayer.mockReturnValue(playerMock4);
            roomInfoMock.getPlayerList.mockReturnValue([
                { id: 'other-player', avatar: 3 },
            ] as Player[]);

            const result = await playerService.handleAvatarSelected(socketMock as Socket, playerMock4);

            expect(result).toBe(false);
            expect(playerMock4.avatar).toBe(2);
        });
    });

    it('should toggle room lock when not automatically locked', () => {
        const roomInfoMock = {
            isFull: jest.fn().mockReturnValue(false),
            isLocked: false,
            playerCount: 2,
            maxPlayers: 4
        } as unknown as jest.Mocked<RoomInfo>;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);

        // Premier appel: verrouilage
        const firstToggle = playerService.toggleRoomLock('mock-room-id');
        expect(roomInfoMock.isLocked).toBe(true);
        expect(firstToggle).toBe(true);

        // Deuxième appel: déverrouillage
        const secondToggle = playerService.toggleRoomLock('mock-room-id');
        expect(roomInfoMock.isLocked).toBe(false);
        expect(secondToggle).toBe(false);
    });

    it('should return error if room is locked but not full', () => {
        const currentPlayer = {
            id: 'player-id',
            roomId: 'mock-room-id',
            name: 'player1'
        } as unknown as jest.Mocked<Player>;

        const roomInfoMock = {
            isLocked: true,
            playerCount: 2,
            maxPlayers: 4,
            getPlayerList: jest.fn().mockReturnValue([])
        } as unknown as RoomInfo;

        roomServiceMock.getRoomInfo.mockReturnValue(roomInfoMock);

        const result = playerService.validatePlayerInfo(currentPlayer);

        expect(result.success).toBe(false);
        expect(result.error).toBe(`La salle ${currentPlayer.roomId} a été vérouillée. Veuillez réessayer ou retourner au menu.`);
    });
});
