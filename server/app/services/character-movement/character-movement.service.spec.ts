/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { GameIds } from '@app-server/constants/interfaces';
import { CombatService } from '@app-server/services/combat/combat.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { DiceOption, GameMode, ItemType, TileType } from '@common/enums';
import { Coords, Player, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Test, TestingModule } from '@nestjs/testing';
import fastPriorityQueue from 'fastpriorityqueue';
import { CharacterMovementService } from './character-movement.service';

describe('CharacterMovementService', () => {
    let movementService: CharacterMovementService;
    let roomService: jest.Mocked<RoomStateService>;
    let helperService: jest.Mocked<HelperService>;
    let combatService: jest.Mocked<CombatService>;

    const ROOM_ID = 'test-room';
    const PLAYER_ID = 'test-player';

    const playerMock: Player = {
        id: PLAYER_ID,
        name: 'Test Player',
        roomId: ROOM_ID,
        score: 0,
        avatar: 1,
        isOrganizer: false,
        isVirtual: false,
        isReady: false,
        isPlaying: true,
        isWinner: false,
        isActive: true,
        team: 'WARRIORS',
        attributes: {
            health: 4,
            attack: 4,
            defense: 4,
            speed: 4,
            maxHealth: 6,
            movement: 5,
            action: 2,
            evade: 2,
            d4: DiceOption.NONE,
            d6: DiceOption.NONE,
        },
        inventory: []
    };

    const createBasicRoomInfoMock = (overrides = {}) => {
        return {
            turnData: { moves: {}, actions: [] },
            turnOrder: [PLAYER_ID],
            currentTurn: 0,
            getPlayer: jest.fn().mockReturnValue(playerMock),
            emitToPlayer: jest.fn(),
            emitToRoom: jest.fn(),
            getBoardTile: jest.fn().mockReturnValue({ type: TileType.BASE, playerId: null, item: ItemType.NONE }),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
            getPlayerAttributes: jest.fn().mockReturnValue({ ...playerMock.attributes }),
            isTurnDone: jest.fn().mockReturnValue(false),
            boardSize: { x: 10, y: 10 },
            ...overrides
        } as unknown as jest.Mocked<RoomInfo>;
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CharacterMovementService,
                {
                    provide: RoomStateService,
                    useValue: {
                        getRoomInfo: jest.fn()
                    }
                },
                {
                    provide: HelperService,
                    useValue: {
                        reconstructPath: jest.fn(),
                        isValidCoord: jest.fn().mockReturnValue(true),
                        addCoords: jest.fn(),
                        toString: jest.fn(),
                        isTileDoor: jest.fn(),
                        reverseDoorState: jest.fn(),
                        isGameTileFree: jest.fn().mockReturnValue(true)
                    }
                },
                {
                    provide: CombatService,
                    useValue: {
                        startCombat: jest.fn()
                    }
                }
            ],
        }).compile();

        movementService = module.get<CharacterMovementService>(CharacterMovementService);
        roomService = module.get(RoomStateService);
        helperService = module.get(HelperService);
        combatService = module.get(CombatService);

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(movementService).toBeDefined();
    });

    it('should return true if it is not the player\'s turn', () => {
        const mockRoom = createBasicRoomInfoMock({
            turnOrder: ['player2', 'player1'],
            turnData: { actions: [{ x: 1, y: 1 }] }
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.doAction(ROOM_ID, PLAYER_ID, { x: 1, y: 1 });
        expect(result).toBe(true);
    });

    it('should return true if the action is not in the list of valid actions', () => {
        const coords: Coords = { x: 2, y: 2 };
        const mockRoom = createBasicRoomInfoMock({
            turnData: {
                actions: [{ x: 1, y: 1 }],
            },
            turnOrder: ['player1'],
            currentTurn: 0,
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.doAction(ROOM_ID, 'player1', coords);
        expect(result).toBe(true);
    });

    it('should return false if there is already a player on the tile', () => {
        const targetPosition = { x: 1, y: 1 };
        const mockRoom = createBasicRoomInfoMock({
            turnOrder: ['player1'],
            turnData: {
                actions: [targetPosition],
            },
            getBoardTile: jest.fn().mockReturnValue({ playerId: 'player2', type: 'FLOOR' }),
            gameMode: GameMode.NORMAL
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.doAction(ROOM_ID, 'player1', targetPosition);
        expect(result).toBe(false);
    });

    it('should change door state and return true if tile is a door', () => {
        const movePosition = { x: 1, y: 1 };
        const mockRoom = createBasicRoomInfoMock({
            turnOrder: ['player1'],
            turnData: {
                actions: [movePosition],
            },
            getBoardTile: jest.fn().mockReturnValue({
                type: TileType.DOOR,
                playerId: null
            }),
            getPlayer: jest.fn().mockReturnValue({
                ...playerMock,
                inventory: []
            })
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        helperService.isTileDoor.mockReturnValue(true);
        helperService.reverseDoorState.mockReturnValue(TileType.OPENED_DOOR);

        const result = movementService.doAction(ROOM_ID, 'player1', movePosition);

        expect(result).toBe(true);
        expect(helperService.reverseDoorState).toHaveBeenCalledWith(TileType.DOOR);
        expect(mockRoom.emitToRoom).toHaveBeenCalledWith(
            SocketEvent.UpdateTileType,
            { coords: movePosition, type: TileType.OPENED_DOOR }
        );
    });

    it('should return an empty path if the move is not valid', () => {
        const coords: Coords = { x: 2, y: 2 };
        const mockRoom = createBasicRoomInfoMock({
            turnData: { moves: {} }
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, coords);
        expect(result).toEqual([]);
    });

    it('should move the player to a valid position and return the path', () => {
        const targetCoords: Coords = { x: 2, y: 2 };
        const validMove: ValidMove = {
            coords: targetCoords,
            cost: 1,
            previous: { x: 1, y: 1 },
        };

        const mockRoom = createBasicRoomInfoMock({
            turnData: { moves: { ['x2y2']: validMove } }
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        helperService.reconstructPath.mockReturnValue([{ x: 1, y: 1 }, { x: 2, y: 2 }]);

        jest.spyOn(movementService, 'updateRemainingMovement' as any).mockImplementation();
        jest.spyOn(movementService, 'updatePlayerBoardPos' as any).mockImplementation();

        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, targetCoords);

        expect(result).toEqual([{ x: 1, y: 1 }, { x: 2, y: 2 }]);
        expect(movementService['updateRemainingMovement']).toHaveBeenCalledWith(mockRoom, PLAYER_ID, 1);
        expect(movementService['updatePlayerBoardPos']).toHaveBeenCalledWith(mockRoom, PLAYER_ID, { x: 2, y: 2 });
    });

    it('should process valid actions before calculating moves', () => {
        const speed = 3;
        const mockRoom = createBasicRoomInfoMock();

        jest.spyOn(movementService, 'processValidActions').mockImplementation();
        jest.spyOn(movementService, 'moveDjikstra' as any).mockImplementation();

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        movementService.processValidMoves(ROOM_ID, PLAYER_ID, speed);
        expect(movementService.processValidActions).toHaveBeenCalledWith(ROOM_ID, PLAYER_ID);
    });

    it('should end the timer if turn is done after processing valid moves', () => {
        const speed = 3;
        const mockRoom = createBasicRoomInfoMock({
            isTurnDone: jest.fn().mockReturnValue(true),
            timer: { end: jest.fn() }
        });

        jest.spyOn(movementService, 'processValidActions').mockImplementation();
        jest.spyOn(movementService, 'moveDjikstra' as any).mockImplementation();

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        movementService.processValidMoves(ROOM_ID, PLAYER_ID, speed);
        expect(mockRoom.timer.end).toHaveBeenCalled();
    });

    it('should update player movement correctly by subtracting the cost', () => {
        const initialMovement = 10;
        const movementCost = 3;
        const mockRoom = createBasicRoomInfoMock({
            getPlayerAttributes: jest.fn().mockReturnValue({ movement: initialMovement }),
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        movementService['updateRemainingMovement'](mockRoom, PLAYER_ID, movementCost);
        expect(mockRoom.getPlayerAttributes).toHaveBeenCalledWith(PLAYER_ID);
        expect(mockRoom.getPlayerAttributes(PLAYER_ID).movement).toBe(initialMovement - movementCost);
    });

    it('should update the player position on the board', () => {
        const currentPos: Coords = { x: 1, y: 1 };
        const newPos: Coords = { x: 2, y: 2 };

        const mockRoom = createBasicRoomInfoMock({
            getPlayerCoords: jest.fn().mockReturnValue({ current: currentPos }),
            getBoardTile: jest.fn().mockReturnValue({ playerId: null }),
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        movementService['updatePlayerBoardPos'](mockRoom, PLAYER_ID, newPos);

        expect(mockRoom.getBoardTile).toHaveBeenCalledWith(currentPos);
        expect(mockRoom.getBoardTile).toHaveBeenCalledWith(newPos);
        expect(mockRoom.getBoardTile(newPos).playerId).toBe(PLAYER_ID);
    });

    it('should return null if the direction is invalid in validateDjikstraDirection', () => {
        const currentMove: ValidMove = { coords: { x: 1, y: 1 }, cost: 0, previous: { x: 0, y: 0 } };
        const direction: Coords = { x: 1, y: 0 };
        const mockRoom = createBasicRoomInfoMock({
            getBoardTile: jest.fn().mockReturnValue({ playerId: 'anotherPlayer', type: TileType.BASE, item: ItemType.NONE }),
        });

        helperService.isValidCoord.mockReturnValue(true);

        const result = movementService['validateDjikstraDirection'](currentMove, direction, mockRoom);
        expect(result).toBeNull();
    });

    it('should return valid move if direction is valid in validateDjikstraDirection', () => {
        const currentMove: ValidMove = { coords: { x: 1, y: 1 }, cost: 0, previous: { x: 0, y: 0 } };
        const direction: Coords = { x: 1, y: 0 };
        const mockRoom = createBasicRoomInfoMock({
            getBoardTile: jest.fn().mockReturnValue({ type: TileType.BASE, item: ItemType.NONE }),
            turnData: {
                moves: {
                    ['x1y1']: { coords: { x: 1, y: 1 }, cost: 0, previous: null },
                },
            }
        });

        helperService.isValidCoord.mockReturnValue(true);
        helperService.addCoords = jest.fn().mockReturnValue({ x: 2, y: 1 });

        const result = movementService['validateDjikstraDirection'](currentMove, direction, mockRoom);
        expect(result).toEqual({
            coords: { x: 2, y: 1 },
            cost: 1,
            previous: { x: 1, y: 1 }
        });
    });

    it('should return null if newCoords are not valid', () => {
        const currentMove: ValidMove = { coords: { x: 1, y: 1 }, cost: 0, previous: { x: 0, y: 0 } };
        const direction: Coords = { x: 1, y: 0 };
        const mockRoom = createBasicRoomInfoMock();

        helperService.isValidCoord = jest.fn().mockReturnValue(false);

        const result = movementService['validateDjikstraDirection'](currentMove, direction, mockRoom);
        expect(result).toBeNull();
    });

    it('should correctly add valid moves to roomInfo.turnData.moves', () => {
        const startCoords = { x: 1, y: 1 };
        const currentMove: ValidMove = { coords: startCoords, cost: 0 };
        const pq = new fastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);
        pq.add(currentMove);

        const mockRoom = createBasicRoomInfoMock({
            getBoardTile: jest.fn().mockReturnValue({ type: TileType.BASE, playerId: undefined }),
            turnData: { moves: {} }
        });

        helperService.isValidCoord.mockReturnValue(true);
        helperService.addCoords.mockImplementation((coords, direction) => ({
            x: coords.x + direction.x,
            y: coords.y + direction.y,
        }));
        helperService.toString.mockImplementation((coords) => `${coords.x},${coords.y}`);

        movementService['moveDjikstra'](pq, 2, mockRoom);
        const expectedKey = '2,1';
        expect(mockRoom.turnData.moves[expectedKey]).toEqual({
            coords: { x: 2, y: 1 },
            cost: 1,
            previous: { x: 1, y: 1 },
        });

        Object.values(mockRoom.turnData.moves).forEach((move) => {
            expect(move.cost).toBeGreaterThanOrEqual(0);
        });
    });

    it('should return false and emit TeamCombatError if players are from the same team in CTF mode', () => {
        const targetPosition = { x: 1, y: 1 };
        const playerWithTeam: Player = {
            ...playerMock,
            team: 'WARRIORS'
        };

        const targetPlayerWithSameTeam: Player = {
            ...playerMock,
            id: 'target-player',
            team: 'WARRIORS'
        };

        const mockRoom = createBasicRoomInfoMock({
            turnData: {
                actions: [targetPosition],
            },
            getBoardTile: jest.fn().mockReturnValue({
                playerId: 'target-player',
                type: TileType.BASE
            }),
            getPlayer: jest.fn()
                .mockImplementationOnce(() => playerWithTeam)
                .mockImplementationOnce(() => targetPlayerWithSameTeam),
            gameMode: GameMode.CTF
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.doAction(ROOM_ID, PLAYER_ID, targetPosition);

        expect(result).toBe(false);
        expect(mockRoom.emitToPlayer).toHaveBeenCalledWith(
            SocketEvent.TeamCombatError,
            null,
            PLAYER_ID
        );
        expect(combatService.startCombat).not.toHaveBeenCalled();
    });

    it('should return player to nearest free spawn', () => {
        const mockRoom = createBasicRoomInfoMock({
            getPlayerData: jest.fn().mockReturnValue({
                coords: { current: { x: 5, y: 5 }, init: { x: 1, y: 1 } },
                player: { avatar: 'test-avatar' }
            }),
            getBoardTile: jest.fn()
                .mockImplementationOnce(() => ({ type: TileType.BASE, playerId: PLAYER_ID }))
                .mockImplementationOnce(() => ({}))
                .mockImplementationOnce(() => ({}))
                .mockImplementationOnce(() => ({ type: TileType.BASE, playerId: PLAYER_ID }))
        });

        const findNearestFreeSpotMock = jest.spyOn(movementService, 'findNearestFreeSpot' as any)
            .mockReturnValue({ x: 2, y: 2 });

        movementService.returnPlayerToSpawn(mockRoom, PLAYER_ID);

        expect(mockRoom.getBoardTile).toHaveBeenCalledWith({ x: 5, y: 5 });
        expect(mockRoom.getBoardTile({ x: 5, y: 5 }).playerId).toBeUndefined();

        expect(mockRoom.getBoardTile).toHaveBeenCalledWith({ x: 2, y: 2 });
        expect(mockRoom.getBoardTile({ x: 2, y: 2 }).playerId).toBe(PLAYER_ID);

        expect(mockRoom.emitToRoom).toHaveBeenCalledWith(SocketEvent.WarpPlayer, {
            avatar: 'test-avatar',
            coords: { x: 2, y: 2 }
        });
        findNearestFreeSpotMock.mockRestore();
    });

    it('should return true and warp player if the warp request is valid', () => {
        const ids: GameIds = { room: 'room-123', player: 'player-1' };
        const targetCoords: Coords = { x: 3, y: 3 };

        const mockRoom = createBasicRoomInfoMock({
            isDebug: true,
            turnOrder: ['player-1', 'player-2'],
            currentTurn: 0,
            getBoardTile: jest.fn()
                .mockReturnValueOnce({ playerId: null })
                .mockReturnValueOnce({ playerId: null })
                .mockReturnValueOnce({})
                .mockReturnValueOnce({ playerId: 'player-1' }),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
            getPlayer: jest.fn().mockReturnValue({ avatar: 'test-avatar' })
        });

        const helperServiceMock = {
            isGameTileFree: jest.fn().mockReturnValue(true),
        };

        const roomServiceMock = {
            getRoomInfo: jest.fn().mockReturnValue(mockRoom),
        };

        const movementService3 = new CharacterMovementService(
            roomServiceMock as any,
            helperServiceMock as any,
            combatService as any
        );

        const result = movementService3.warpRequest(ids, targetCoords);

        expect(result).toBe(true);

        expect(mockRoom.getPlayerCoords).toHaveBeenCalledWith('player-1');
        expect(mockRoom.getPlayerCoords('player-1').current).toEqual(targetCoords);

        expect(mockRoom.getBoardTile).toHaveBeenCalledWith({ x: 1, y: 1 });
        expect(mockRoom.getBoardTile).toHaveBeenCalledWith(targetCoords);
        expect(mockRoom.emitToRoom).toHaveBeenCalledWith(SocketEvent.WarpPlayer, {
            avatar: 'test-avatar',
            coords: { x: 3, y: 3 },
        });
    });

    it('should return false if room is not in debug mode', () => {
        const ids: GameIds = { room: 'room-1', player: 'player-1' };
        const coords: Coords = { x: 5, y: 5 };

        const mockRoom = createBasicRoomInfoMock({
            isDebug: false,
            turnOrder: ['player-1'],
            currentTurn: 0
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.warpRequest(ids, coords);

        expect(result).toBe(false);
    });

    it('should return false if current turn is not the player\'s turn', () => {
        const ids: GameIds = { room: 'room-1', player: 'player-2' };
        const coords: Coords = { x: 5, y: 5 };

        const mockRoom = createBasicRoomInfoMock({
            isDebug: true,
            turnOrder: ['player-1'],
            currentTurn: 0
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.warpRequest(ids, coords);
        expect(result).toBe(false);
    });

    it('should find the nearest free spot', () => {
        const mockRoom = createBasicRoomInfoMock({
            boardSize: { width: 10, height: 10 },
            getBoardTile: jest.fn()
                .mockReturnValueOnce({ playerId: 'player-1' })
                .mockReturnValueOnce({ playerId: null })
                .mockReturnValueOnce({ playerId: null }),
            isDebug: true,
        });

        const helperServiceMock = {
            isGameTileFree: jest.fn().mockImplementation((tile) => tile.playerId === null),
            addCoords: jest.fn().mockImplementation((coords5, direction) => {
                return { x: coords5.x + direction.x, y: coords5.y + direction.y };
            }),
            isValidCoord: jest.fn().mockReturnValue(true),
            toString: jest.fn().mockImplementation((coords4) => `${coords4.x},${coords4.y}`),
        };

        const newMovementService = new CharacterMovementService(
            roomService as any,
            helperServiceMock as any,
            combatService as any
        );

        const coords = { x: 1, y: 1 };
        const playerId = 'player-1';

        const result = newMovementService['findNearestFreeSpot'](mockRoom, coords, playerId);
        expect(result).toEqual({ x: 1, y: 0 });
    });

    it('should return null if no free spot is found', () => {
        const THREE = 3;
        const mockRoom = createBasicRoomInfoMock({
            boardSize: { width: 10, height: 10 },
            getBoardTile: jest.fn()
                .mockReturnValueOnce({ playerId: 'player-1' })
                .mockReturnValueOnce({ playerId: 'player-1' })
                .mockReturnValueOnce({ playerId: 'player-1' }),
            isDebug: true,
        });

        const helperServiceMock = {
            isGameTileFree: jest.fn().mockReturnValue(false),
            addCoords: jest.fn().mockImplementation((coords3, direction) => {
                return { x: coords3.x + direction.x, y: coords3.y + direction.y };
            }),
            isValidCoord: jest.fn().mockReturnValue(true),
            toString: jest.fn().mockImplementation((coords2) => `${coords2.x},${coords2.y}`),
        };

        const movementService2 = new CharacterMovementService(
            roomService as any,
            helperServiceMock as any,
            combatService as any
        );

        const coords = { x: 1, y: 1 };
        const playerId = 'player-1';

        const spyOnFastPriorityQueue = jest.spyOn(fastPriorityQueue.prototype, 'add').mockImplementationOnce(() => {
            if (spyOnFastPriorityQueue.mock.calls.length > THREE) {
                throw new Error('Reached max iterations');
            }
        });

        const result = movementService2['findNearestFreeSpot'](mockRoom, coords, playerId);
        expect(result).toBeNull();

        spyOnFastPriorityQueue.mockRestore();
    });

    it('should skip already visited positions when finding nearest free spot', () => {
        const startPosition = { x: 1, y: 1 };
        const helperServiceMock = {
            toString: jest.fn().mockImplementation((pos) => `${pos.x},${pos.y}`),
            isGameTileFree: jest.fn()
                .mockReturnValueOnce(false)
                .mockReturnValueOnce(true),
            isValidCoord: jest.fn().mockReturnValue(true),
            addCoords: jest.fn().mockImplementation((pos, direction) => ({
                x: pos.x + direction.x,
                y: pos.y + direction.y,
            }))
        };

        const mockRoom = createBasicRoomInfoMock({
            getBoardTile: jest.fn()
                .mockReturnValueOnce({
                    type: TileType.BASE,
                    item: ItemType.NONE,
                    playerId: 'someOtherPlayer'
                })
                .mockReturnValueOnce({
                    type: TileType.BASE,
                    item: ItemType.NONE,
                    playerId: undefined
                })
        });

        const newMovementService = new CharacterMovementService(
            roomService,
            helperServiceMock as any,
            combatService
        );

        const result = newMovementService['findNearestFreeSpot'](mockRoom, startPosition, PLAYER_ID);
        expect(result).toBeDefined();
    });

    it('should return empty path if no valid move is found', () => {
        const targetPosition = { x: 3, y: 3 };
        const mockRoom = createBasicRoomInfoMock({
            turnData: { moves: {} }
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, targetPosition);
        expect(result).toEqual([]);
    });

    it('should handle movement with item pickup', () => {
        const startCoords = { x: 0, y: 0 };
        const midCoords = { x: 1, y: 0 };
        const endCoords = { x: 2, y: 0 };

        const validMoves = {
            // eslint-disable-next-line @typescript-eslint/naming-convention
            '0-0': {
                coords: startCoords,
                cost: 0,
            },
            // eslint-disable-next-line @typescript-eslint/naming-convention
            '1-0': {
                coords: midCoords,
                cost: 1,
                previous: startCoords
            },
            // eslint-disable-next-line @typescript-eslint/naming-convention
            '2-0': {
                coords: endCoords,
                cost: 2,
                previous: midCoords
            }
        };

        const mockRoom = createBasicRoomInfoMock({
            turnData: { moves: validMoves },
            getBoardTile: jest.fn().mockImplementation((pos: Coords) => {
                if (pos.x === 0 && pos.y === 0) {
                    return { playerId: PLAYER_ID, item: ItemType.NONE, type: TileType.BASE };
                }
                if (pos.x === 1 && pos.y === 0) {
                    return { playerId: null, item: ItemType.FUNCTION1, type: TileType.BASE };
                }
                return { playerId: null, item: ItemType.NONE, type: TileType.BASE };
            }),
            getPlayerCoords: jest.fn().mockReturnValue({ current: startCoords }),
            getPlayerAttributes: jest.fn().mockReturnValue({ movement: 5 }),
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        helperService.reconstructPath.mockReturnValue([startCoords, midCoords, endCoords]);

        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, endCoords);

        expect(result).toEqual([startCoords, midCoords]);
        expect(mockRoom.emitToPlayer).toHaveBeenCalled();
    });

    it('should complete full path movement when no items are encountered', () => {
        const startCoords = { x: 0, y: 0 };
        const midCoords = { x: 1, y: 0 };
        const endCoords = { x: 2, y: 0 };

        const validMove = {
            coords: endCoords,
            cost: 2,
            previous: midCoords
        };

        const fullPath = [startCoords, midCoords, endCoords];

        const mockRoom = createBasicRoomInfoMock({
            turnData: { moves: { movePos2x0y: validMove } },
            getBoardTile: jest.fn().mockReturnValue({ item: ItemType.NONE }),
            getPlayerCoords: jest.fn().mockReturnValue({ current: startCoords }),
            getPlayerAttributes: jest.fn().mockReturnValue({ movement: 5 }),
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        helperService.reconstructPath.mockReturnValue(fullPath);

        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, endCoords);

        expect(result).toEqual(fullPath);
        expect(mockRoom.emitToPlayer).toHaveBeenCalled();
    });

    it('should add valid action tiles around player based on conditions', () => {
        const mockRoom = createBasicRoomInfoMock({
            getBoardTile: jest.fn().mockImplementation((pos) => {
                const tileMap = {
                    posX6Y5: { playerId: 'enemy', type: TileType.BASE },
                    posX5Y6: { playerId: null, type: TileType.DOOR },
                    posX4Y5: { playerId: null, type: TileType.BASE },
                    posX5Y4: { playerId: null, type: TileType.BASE },
                };
                const key = `posX${pos.x}Y${pos.y}`;
                return tileMap[key] || { playerId: null, type: TileType.BASE };
            }),
            getPlayerData: jest.fn().mockReturnValue({
                coords: { current: { x: 5, y: 5 } },
                player: {
                    attributes: { action: 1 },
                    inventory: []
                }
            }),
        });

        const directionsArray = [
            { x: 1, y: 0 }, { x: 0, y: 1 },
            { x: -1, y: 0 }, { x: 0, y: -1 }
        ];

        jest.spyOn(Object, 'values').mockReturnValue(directionsArray);

        roomService.getRoomInfo.mockReturnValue(mockRoom);

        helperService.addCoords.mockImplementation((coords, dir) => ({
            x: coords.x + dir.x,
            y: coords.y + dir.y
        }));
        helperService.isValidCoord.mockReturnValue(true);
        helperService.isTileDoor.mockImplementation((type) => type === TileType.DOOR);

        const actions = movementService.processValidActions(ROOM_ID, PLAYER_ID);

        expect(actions).toEqual([
            { x: 6, y: 5 },
            { x: 5, y: 6 },
        ]);
        expect(actions.length).toBe(2);
    });

    it('should not allow combat between players of the same team in CTF mode', () => {
        const targetPosition = { x: 1, y: 1 };

        const attackingPlayer = {
            ...playerMock,
            team: 'WIZARDS',
            attributes: {
                ...playerMock.attributes,
                action: 1
            }
        };

        const targetPlayer = {
            ...playerMock,
            id: 'target-player',
            team: 'WIZARDS'
        };

        const testRoomInfo = {
            turnOrder: [PLAYER_ID],
            currentTurn: 0,
            turnData: {
                actions: [targetPosition],
            },
            getBoardTile: jest.fn().mockReturnValue({
                playerId: 'target-player',
                type: TileType.BASE
            }),
            getPlayer: jest.fn((id) => {
                if (id === PLAYER_ID) return attackingPlayer;
                if (id === 'target-player') return targetPlayer;
                return null;
            }),
            emitToPlayer: jest.fn(),
            gameMode: GameMode.CTF,
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 0, y: 0 } }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(testRoomInfo);

        const result = movementService.doAction(ROOM_ID, PLAYER_ID, targetPosition);

        expect(result).toBe(false);

        expect(testRoomInfo.emitToPlayer).toHaveBeenCalledWith(
            SocketEvent.TeamCombatError,
            null,
            PLAYER_ID
        );

        expect(combatService.startCombat).not.toHaveBeenCalled();
    });

    it('should return false when tile is not free in handleWarp', () => {
        const targetCoords: Coords = { x: 3, y: 3 };
        const ids: GameIds = { room: 'test-room', player: 'test-player' };

        const mockTile = {
            playerId: 'another-player',
            item: ItemType.NONE
        };

        const mockRoom = createBasicRoomInfoMock({
            getBoardTile: jest.fn().mockReturnValue(mockTile),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } })
        });

        helperService.isGameTileFree.mockReturnValue(false);

        roomService.getRoomInfo.mockReturnValue(mockRoom);

        const result = movementService['handleWarp'](mockRoom, targetCoords, ids);

        expect(result).toBe(false);

        expect(mockTile.playerId).toBe('another-player');
        expect(mockRoom.emitToRoom).not.toHaveBeenCalled();
    });

    it('should return false when tile contains a START item in handleWarp', () => {
        const targetCoords: Coords = { x: 3, y: 3 };
        const ids: GameIds = { room: 'test-room', player: 'test-player' };

        const mockTile = {
            playerId: null,
            item: ItemType.START
        };

        const mockRoom = createBasicRoomInfoMock({
            getBoardTile: jest.fn().mockReturnValue(mockTile),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } })
        });

        helperService.isGameTileFree.mockReturnValue(true);

        roomService.getRoomInfo.mockReturnValue(mockRoom);

        const result = movementService['handleWarp'](mockRoom, targetCoords, ids);

        expect(result).toBe(false);
        expect(mockTile.playerId).toBeNull();
        expect(mockRoom.emitToRoom).not.toHaveBeenCalled();
    });

    it('should return empty path when not player\'s turn in movePlayer', () => {
        const coords: Coords = { x: 2, y: 2 };
        const mockRoom = createBasicRoomInfoMock({
            turnOrder: ['different-player', 'test-player'],
            currentTurn: 0,
            turnData: {
                moves: {
                    // eslint-disable-next-line @typescript-eslint/naming-convention
                    '2-2': { coords: { x: 2, y: 2 }, cost: 1, previous: { x: 1, y: 1 } }
                }
            }
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);

        const result = movementService.movePlayer(ROOM_ID, 'test-player', coords);

        expect(result).toEqual([]);

        expect(helperService.reconstructPath).not.toHaveBeenCalled();
        expect(mockRoom.emitToPlayer).not.toHaveBeenCalled();
    });

    it('should return undefined when roomInfo is null in processValidActions', () => {
        roomService.getRoomInfo.mockReturnValue(null);
        const result = movementService.processValidActions(ROOM_ID, PLAYER_ID);

        expect(result).toBeUndefined();

        expect(roomService.getRoomInfo).toHaveBeenCalledWith(ROOM_ID);
        expect(roomService.getRoomInfo).toHaveBeenCalledTimes(1);
    });

    it('should return undefined when playerData is null in processValidActions', () => {
        const mockRoom = createBasicRoomInfoMock({
            getPlayerData: jest.fn().mockReturnValue(null)
        });
        roomService.getRoomInfo.mockReturnValue(mockRoom);
        const result = movementService.processValidActions(ROOM_ID, PLAYER_ID);

        expect(result).toBeUndefined();
        expect(roomService.getRoomInfo).toHaveBeenCalledWith(ROOM_ID);
        expect(mockRoom.getPlayerData).toHaveBeenCalledWith(PLAYER_ID);

        const addNewActionsSpy = jest.spyOn(movementService as any, 'addNewActions');
        expect(addNewActionsSpy).not.toHaveBeenCalled();
        addNewActionsSpy.mockRestore();
    });

    describe('processValidActions Specific Cases', () => {
        it('should add action for adjacent player tile when actionsLeft > 0', () => {
            const mockRoom = createBasicRoomInfoMock({
                getPlayerData: jest.fn().mockReturnValue({
                    coords: { current: { x: 1, y: 1 } },
                    player: { attributes: { action: 1 }, inventory: [] }
                }),
                getBoardTile: jest.fn().mockImplementation((coords) => {
                    if (coords.x === 2 && coords.y === 1) return { playerId: 'enemy', type: TileType.BASE };
                    return { playerId: null, type: TileType.BASE };
                })
            });
            roomService.getRoomInfo.mockReturnValue(mockRoom);
            helperService.addCoords.mockImplementation((coords, dir) => ({ x: coords.x + dir.x, y: coords.y + dir.y }));

            const actions = movementService.processValidActions(ROOM_ID, PLAYER_ID);
            expect(actions).toContainEqual({ x: 2, y: 1 });
        });

        it('should add action for adjacent door tile when actionsLeft > 0', () => {
            const mockRoom = createBasicRoomInfoMock({
                getPlayerData: jest.fn().mockReturnValue({
                    coords: { current: { x: 1, y: 1 } },
                    player: { attributes: { action: 1 }, inventory: [] }
                }),
                getBoardTile: jest.fn().mockImplementation((coords) => {
                    if (coords.x === 2 && coords.y === 1) return { playerId: null, type: TileType.DOOR };
                    return { playerId: null, type: TileType.BASE };
                })
            });
            roomService.getRoomInfo.mockReturnValue(mockRoom);
            helperService.addCoords.mockImplementation((coords, dir) => ({ x: coords.x + dir.x, y: coords.y + dir.y }));
            helperService.isTileDoor.mockImplementation((type) => type === TileType.DOOR);

            const actions = movementService.processValidActions(ROOM_ID, PLAYER_ID);
            expect(actions).toContainEqual({ x: 2, y: 1 });
        });

        it('should add action for adjacent door tile when player has FUNCTION1 item (even if actionsLeft = 0)', () => {
            const mockRoom = createBasicRoomInfoMock({
                getPlayerData: jest.fn().mockReturnValue({
                    coords: { current: { x: 1, y: 1 } },
                    player: { attributes: { action: 0 }, inventory: [ItemType.FUNCTION1] }
                }),
                getBoardTile: jest.fn().mockImplementation((coords) => {
                    if (coords.x === 2 && coords.y === 1) return { playerId: null, type: TileType.DOOR };
                    return { playerId: null, type: TileType.BASE };
                })
            });
            roomService.getRoomInfo.mockReturnValue(mockRoom);
            helperService.addCoords.mockImplementation((coords, dir) => ({ x: coords.x + dir.x, y: coords.y + dir.y }));
            helperService.isTileDoor.mockImplementation((type) => type === TileType.DOOR);

            const actions = movementService.processValidActions(ROOM_ID, PLAYER_ID);
            expect(actions).toContainEqual({ x: 2, y: 1 });
        });

        it('should not add action if adjacent coordinate is invalid', () => {
            const mockRoom = createBasicRoomInfoMock({
                getPlayerData: jest.fn().mockReturnValue({
                    coords: { current: { x: 0, y: 0 } },
                    player: { attributes: { action: 1 }, inventory: [] }
                }),
                boardSize: { x: 5, y: 5 }
            });
            roomService.getRoomInfo.mockReturnValue(mockRoom);
            helperService.addCoords.mockImplementation((coords, dir) => ({ x: coords.x + dir.x, y: coords.y + dir.y }));

            helperService.isValidCoord.mockImplementation((coords) => coords.x >= 0 && coords.y >= 0);

            const actions = movementService.processValidActions(ROOM_ID, PLAYER_ID);

            expect(actions).not.toContainEqual({ x: -1, y: 0 });
            expect(actions).not.toContainEqual({ x: 0, y: -1 });
            const MAX_EXPECTED_ACTIONS = 4;
            expect(actions.length).toBeLessThan(MAX_EXPECTED_ACTIONS);
        });
    });

    describe('findNearestFreeSpot Specific Cases', () => {
        it('should handle revisiting a spot during search', () => {
            const startCoords = { x: 0, y: 0 };
            const mockRoom = createBasicRoomInfoMock({
                boardSize: { width: 2, height: 2 },
                getBoardTile: jest.fn().mockImplementation((pos) => {
                    if (pos.x === 0 && pos.y === 0) return { playerId: PLAYER_ID };

                    return { playerId: null };
                })
            });

            const helperServiceMock = {
                isGameTileFree: jest.fn().mockImplementation((tile) => tile.playerId === null),
                addCoords: jest.fn().mockImplementation((coords, direction) => ({ x: coords.x + direction.x, y: coords.y + direction.y })),
                isValidCoord: jest.fn().mockImplementation((coords, boardSize) => {
                    return coords.x >= 0 && coords.x < boardSize.width && coords.y >= 0 && coords.y < boardSize.height;
                }),
                toString: jest.fn().mockImplementation((coords) => `${coords.x},${coords.y}`),
            };

            const newMovementService = new CharacterMovementService(
                roomService as any,
                helperServiceMock as any,
                combatService as any
            );

            roomService.getRoomInfo.mockReturnValue(mockRoom);
            const result = newMovementService['findNearestFreeSpot'](mockRoom, startCoords, PLAYER_ID);


            const validResults = [{ x: 1, y: 0 }, { x: 1, y: 1 }];
            const resultMatches = validResults.some(
                (validPos) => validPos.x === result.x && validPos.y === result.y
            );
            expect(resultMatches).toBe(true);


            const callCount = helperServiceMock.toString.mock.calls.length;
            const MIN_EXPECTED_CALLS = 1;
            expect(callCount).toBeGreaterThanOrEqual(MIN_EXPECTED_CALLS);
        });


        it('should test all possible branches in doAction for non-player, non-door tiles', () => {

            const playerWithAction = {
                ...playerMock,
                id: 'active-player',
                attributes: { ...playerMock.attributes, action: 2 }
            };


            const mockRoom = createBasicRoomInfoMock({
                turnOrder: ['active-player'],
                currentTurn: 0,
                turnData: {
                    actions: [{ x: 2, y: 2 }],
                    moves: {}
                },
                getPlayer: jest.fn().mockReturnValue(playerWithAction),
                getBoardTile: jest.fn().mockReturnValue({
                    type: TileType.BASE,
                    playerId: null,
                    item: ItemType.NONE
                }),
            });

            roomService.getRoomInfo.mockReturnValue(mockRoom);
            helperService.isTileDoor.mockReturnValue(false);


            const result = movementService.doAction(ROOM_ID, 'active-player', { x: 2, y: 2 });


            expect(result).toBe(false);

            expect(playerWithAction.attributes.action).toBe(2);

            expect(mockRoom.emitToPlayer).toHaveBeenCalledWith(
                SocketEvent.UpdateCurrentPlayer,
                expect.anything(),
                'active-player'
            );
        });

        it('should handle adjacent coordinates being invalid', () => {
            const startCoords = { x: 0, y: 0 };
            const targetCoords = { x: 1, y: 0 };
            const mockRoom = createBasicRoomInfoMock({
                boardSize: { width: 2, height: 1 },
                getBoardTile: jest.fn().mockImplementation((pos) => {
                    if (pos.x === targetCoords.x && pos.y === targetCoords.y) return { playerId: null };
                    if (pos.x === startCoords.x && pos.y === startCoords.y) return { playerId: PLAYER_ID };
                    return { playerId: 'occupied' };
                })
            });

            const helperServiceMock = {
                isGameTileFree: jest.fn().mockImplementation((tile) => tile.playerId === null),
                addCoords: jest.fn().mockImplementation((coords, direction) => ({ x: coords.x + direction.x, y: coords.y + direction.y })),
                isValidCoord: jest.fn().mockImplementation((coords, boardSize) => {

                    return coords.y === 0 && coords.x >= 0 && coords.x < boardSize.width;
                }),
                toString: jest.fn().mockImplementation((coords) => `${coords.x},${coords.y}`),
            };

            const newMovementService = new CharacterMovementService(
                roomService as any,
                helperServiceMock as any,
                combatService as any
            );
            roomService.getRoomInfo.mockReturnValue(mockRoom);

            const result = newMovementService['findNearestFreeSpot'](mockRoom, startCoords, PLAYER_ID);
            expect(result).toEqual(targetCoords);

            expect(helperServiceMock.isValidCoord).toHaveBeenCalledWith(expect.objectContaining({ y: 1 }), expect.any(Object));
            expect(helperServiceMock.isValidCoord).toHaveReturnedWith(false);
        });
    });

    it('doAction should return false when target tile is neither player nor door', () => {
        const targetPosition = { x: 1, y: 1 };
        const playerWithAction = { ...playerMock, attributes: { ...playerMock.attributes, action: 1 } };
        const mockRoom = createBasicRoomInfoMock({
            turnData: { actions: [targetPosition], moves: {} },
            getPlayer: jest.fn().mockReturnValue(playerWithAction),
            getBoardTile: jest.fn().mockReturnValue({ type: TileType.BASE, playerId: null, item: ItemType.NONE }),
        });
        roomService.getRoomInfo.mockReturnValue(mockRoom);
        helperService.isTileDoor.mockReturnValue(false);


        const emitSpy = jest.spyOn(mockRoom, 'emitToPlayer');


        mockRoom.turnOrder = [playerWithAction.id];
        mockRoom.currentTurn = 0;


        const correctedResult = movementService.doAction(ROOM_ID, playerWithAction.id, targetPosition);

        expect(correctedResult).toBe(false);
        expect(combatService.startCombat).not.toHaveBeenCalled();
        expect(helperService.reverseDoorState).not.toHaveBeenCalled();
        expect(mockRoom.getPlayer(playerWithAction.id).attributes.action).toBe(1);
        expect(emitSpy).toHaveBeenCalledWith(SocketEvent.UpdateCurrentPlayer, expect.anything(), playerWithAction.id);
    });


    it('should test specifically the condition on line 29 in doAction', () => {
        const invalidActionCoords: Coords = { x: 99, y: 99 };
        const mockRoom = createBasicRoomInfoMock({
            turnOrder: ['test-player'],
            currentTurn: 0,
            turnData: {
                actions: [{ x: 1, y: 1 }, { x: 2, y: 2 }],
            }
        });

        roomService.getRoomInfo.mockReturnValue(mockRoom);


        const result = movementService.doAction(ROOM_ID, 'test-player', invalidActionCoords);

        expect(result).toBe(true);

        expect(mockRoom.getBoardTile).not.toHaveBeenCalled();
        expect(mockRoom.getPlayer).not.toHaveBeenCalled();
    });

    describe('findNearestFreeSpot Edge Cases', () => {
        it('should find the nearest free spot with a specific board layout', () => {

            const startCoords = { x: 0, y: 0 };
            const mockRoom = createBasicRoomInfoMock({
                boardSize: { width: 5, height: 5 },
                getBoardTile: jest.fn().mockImplementation((pos) => {


                    if (pos.x === startCoords.x && pos.y === startCoords.y) {
                        return { playerId: PLAYER_ID };
                    } else if (pos.x === 1 && pos.y === 1) {
                        return { playerId: null };
                    } else if ((pos.x === 0 && pos.y === 1) || (pos.x === 1 && pos.y === 0)) {
                        return { playerId: null };
                    }

                    return { playerId: 'obstacle' };
                })
            });


            const helperServiceMock = {
                isGameTileFree: jest.fn().mockImplementation((tile) => tile.playerId === null),
                addCoords: jest.fn().mockImplementation((coords, direction) => ({
                    x: coords.x + direction.x,
                    y: coords.y + direction.y
                })),

                isValidCoord: jest.fn().mockReturnValue(true),

                toString: jest.fn().mockImplementation((coords) => `${coords.x},${coords.y}`)
            };

            const newMovementService = new CharacterMovementService(
                roomService as any,
                helperServiceMock as any,
                combatService as any
            );

            const result = newMovementService['findNearestFreeSpot'](mockRoom, startCoords, PLAYER_ID);


            const validResults = [{ x: 1, y: 0 }, { x: 1, y: 1 }];
            const resultMatches = validResults.some(
                (validPos) => validPos.x === result.x && validPos.y === result.y
            );
            expect(resultMatches).toBe(true);


            const callCount = helperServiceMock.toString.mock.calls.length;
            const MIN_EXPECTED_CALLS = 1;
            expect(callCount).toBeGreaterThanOrEqual(MIN_EXPECTED_CALLS);
        });
    });


    it('should correctly determine if an action is valid', () => {
        const validCoords = { x: 1, y: 1 };
        const invalidCoords = { x: 99, y: 99 };

        const mockRoom = createBasicRoomInfoMock({
            turnData: {
                actions: [validCoords]
            }
        });


        const isValidActionResult1 = movementService['isValidAction'](mockRoom, validCoords);
        const isValidActionResult2 = movementService['isValidAction'](mockRoom, invalidCoords);

        expect(isValidActionResult1).toBe(true);
        expect(isValidActionResult2).toBe(false);
    });


    it('should correctly determine if a node has been visited', () => {
        const visited = new Set<string>();
        const nodeKey1 = '0,0';
        const nodeKey2 = '1,1';

        visited.add(nodeKey1);


        const isVisitedResult1 = movementService['isNodeVisited'](visited, nodeKey1);
        const isVisitedResult2 = movementService['isNodeVisited'](visited, nodeKey2);

        expect(isVisitedResult1).toBe(true);
        expect(isVisitedResult2).toBe(false);
    });


    it('should correctly calculate Manhattan distance between two points', () => {
        const point1 = { x: 0, y: 0 };
        const point2 = { x: 3, y: 4 };
        const point3 = { x: -2, y: 1 };


        const distance1 = movementService['calculateManhattanDistance'](point1, point2);
        const distance2 = movementService['calculateManhattanDistance'](point2, point3);


        const EXPECTED_DISTANCE_1 = 7;
        const EXPECTED_DISTANCE_2 = 8;
        expect(distance1).toBe(EXPECTED_DISTANCE_1);
        expect(distance2).toBe(EXPECTED_DISTANCE_2);
    });


    it('should correctly check if a tile is free', () => {

        const mockRoom = createBasicRoomInfoMock({
            getBoardTile: jest.fn().mockReturnValue({ playerId: null }),
        });


        helperService.isGameTileFree.mockImplementation(() => true);


        const result = movementService['isFreeTile'](mockRoom, { x: 0, y: 0 }, 'player1');


        expect(mockRoom.getBoardTile).toHaveBeenCalled();
        expect(helperService.isGameTileFree).toHaveBeenCalled();


        expect(result).toBe(true);
    });

});
