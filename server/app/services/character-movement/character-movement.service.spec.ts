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
                        isValidCoord: jest.fn(),
                        addCoords: jest.fn(),
                        toString: jest.fn(),
                        isTileDoor: jest.fn(),
                        reverseDoorState: jest.fn(),
                        isGameTileFree: jest.fn()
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
        const testRoomInfo = {
            turnOrder: ['player2', 'player1'],
            currentTurn: 0,
            TurnData: { actions: [{ x: 1, y: 1 }] },
            getBoardTile: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(testRoomInfo);
        const result = movementService.doAction(ROOM_ID, PLAYER_ID, { x: 1, y: 1 });
        expect(result).toBe(true);
    });

    it('should return true if the action is not in the list of valid actions', () => {
        const coords: Coords = { x: 2, y: 2 };
        const roomInfoMock3 = {
            turnOrder: ['player1'],
            currentTurn: 0,
            TurnData: {
                actions: [{ x: 1, y: 1 }],
            },
            getBoardTile: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock3);
        const result = movementService.doAction(ROOM_ID, PLAYER_ID, coords);
        expect(result).toBe(true);
    });

    it('should return false if there is already a player on the tile', () => {
        const targetPosition = { x: 1, y: 1 };

        const testRoomInfo2 = {
            turnOrder: ['player1'],
            currentTurn: 0,
            TurnData: {
                actions: [targetPosition],
            },
            getBoardTile: jest.fn().mockReturnValue({ playerId: 'player2', type: 'FLOOR' }),
            getPlayer: jest.fn().mockReturnValue(playerMock),
            emitToPlayer: jest.fn(),
            gameMode: GameMode.NORMAL,
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 0, y: 0 } }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(testRoomInfo2);
        const result = movementService.doAction(ROOM_ID, 'player1', targetPosition);
        expect(result).toBe(false);
    });

    it('should change door state and return true if tile is a door', () => {
        const movePosition = { x: 1, y: 1 };

        const testRoomInfo3 = {
            turnOrder: ['player1'],
            currentTurn: 0,
            TurnData: {
                actions: [movePosition],
            },
            getBoardTile: jest.fn().mockReturnValue({
                type: TileType.DOOR,
                playerId: null
            }),
            getPlayer: jest.fn().mockReturnValue({
                ...playerMock,
                inventory: []
            }),
            emitToRoom: jest.fn(),
            emitToPlayer: jest.fn(),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 0, y: 0 } }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(testRoomInfo3);
        helperService.isTileDoor.mockReturnValue(true);
        helperService.reverseDoorState.mockReturnValue(TileType.OPENED_DOOR);

        const result = movementService.doAction(ROOM_ID, 'player1', movePosition);

        expect(result).toBe(true);
        expect(helperService.reverseDoorState).toHaveBeenCalledWith(TileType.DOOR);
        expect(testRoomInfo3.emitToRoom).toHaveBeenCalledWith(
            SocketEvent.UpdateTileType,
            { coords: movePosition, type: TileType.OPENED_DOOR }
        );
    });

    it('should return an empty path if the move is not valid', () => {
        const coords: Coords = { x: 2, y: 2 };
        const roomInfoMock6 = {
            TurnData: { moves: {} },
            getPlayer: jest.fn().mockReturnValue(playerMock),
            emitToPlayer: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock6);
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

        const roomInfoMock7 = {
            // eslint-disable-next-line @typescript-eslint/naming-convention
            TurnData: { moves: { '2,2': validMove } },
            getPlayer: jest.fn().mockReturnValue(playerMock),
            emitToPlayer: jest.fn(),
            getBoardTile: jest.fn().mockReturnValue({
                playerId: null,
                item: ItemType.NONE,
                type: TileType.BASE
            }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock7);
        helperService.reconstructPath.mockReturnValue([{ x: 1, y: 1 }, { x: 2, y: 2 }]);

        jest.spyOn(movementService, 'updateRemainingMovement' as any).mockImplementation();
        jest.spyOn(movementService, 'updatePlayerBoardPos' as any).mockImplementation();

        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, targetCoords);

        expect(result).toEqual([{ x: 1, y: 1 }, { x: 2, y: 2 }]);
        expect(movementService['updateRemainingMovement']).toHaveBeenCalledWith(roomInfoMock7, PLAYER_ID, 1);
        expect(movementService['updatePlayerBoardPos']).toHaveBeenCalledWith(roomInfoMock7, PLAYER_ID, { x: 2, y: 2 });
    });

    it('should process valid actions before calculating moves', () => {
        const speed = 3;

        jest.spyOn(movementService, 'processValidActions').mockImplementation();
        jest.spyOn(movementService, 'moveDjikstra' as any).mockImplementation();

        const roomInfoMock8 = {
            TurnData: { moves: {} },
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
            isTurnDone: jest.fn().mockReturnValue(false),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock8);
        movementService.processValidMoves(ROOM_ID, PLAYER_ID, speed);
        expect(movementService.processValidActions).toHaveBeenCalledWith(ROOM_ID, PLAYER_ID);
    });

    // it('should call timer.end() if isTurnDone() returns true', () => {
    //     const THREE = 3;
    //     const roomInfoMock9 = {
    //         isTurnDone: jest.fn().mockReturnValue(true),
    //         timer: { end: jest.fn() },
    //         TurnData: { moves: {} },
    //         getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
    //         getPlayerAttributes: jest.fn().mockReturnValue({ action: 1 }),
    //         getPlayerData: jest.fn()
    //     } as unknown as jest.Mocked<RoomInfo>;

    //     roomService.getRoomInfo = jest.fn().mockReturnValue(roomInfoMock9);
    //     movementService.processValidMoves('room1', 'player1', THREE);
    //     expect(roomInfoMock9.timer.end).toHaveBeenCalled();
    // });


    // it('should not add actions if player has no action points and doesnt have the FUNCTION2 item ', () => {
    //     const roomInfoMock10 = {
    //         TurnData: { actions: [] },
    //         getPlayerAttributes: jest.fn().mockReturnValue({ action: 0 }),
    //         getPlayerCoords: jest.fn(),
    //         getPlayerData: jest.fn()
    //     } as unknown as jest.Mocked<RoomInfo>;

    //     roomService.getRoomInfo.mockReturnValue(roomInfoMock10);
    //     movementService.processValidActions(ROOM_ID, PLAYER_ID);
    //     expect(roomInfoMock10.TurnData.actions).toEqual([]);
    // });

    // it('should add valid actions if player has actions remaining', () => {
    //     const roomInfoMock11 = {
    //         TurnData: { actions: [] },
    //         boardSize: { width: 10, height: 10 },
    //         getPlayerAttributes: jest.fn().mockReturnValue({ action: 1 }),
    //         getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 5, y: 5 } }),
    //         getBoardTile: jest.fn().mockReturnValue({ playerId: 'enemy' }),
    //         getPlayerData: jest.fn()
    //     } as unknown as jest.Mocked<RoomInfo>;

    //     roomService.getRoomInfo.mockReturnValue(roomInfoMock11);
    //     helperService.addCoords.mockImplementation((coords, direction) => ({
    //         x: coords.x + direction.x,
    //         y: coords.y + direction.y,
    //     }));
    //     helperService.isValidCoord.mockReturnValue(true);
    //     const actions = movementService.processValidActions(ROOM_ID, PLAYER_ID);
    //     expect(actions.length).toBeGreaterThan(0);
    // });

    // it('should add an action if the tile is a door', () => {
    //     const roomInfoMock12 = {
    //         TurnData: { actions: [] },
    //         boardSize: { width: 10, height: 10 },
    //         getPlayerAttributes: jest.fn().mockReturnValue({ action: 1 }),
    //         getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 5, y: 5 } }),
    //         getBoardTile: jest.fn().mockReturnValue({ playerId: null, type: TileType.DOOR }),
    //         getPlayerData: jest.fn()
    //     } as unknown as jest.Mocked<RoomInfo>;

    //     roomService.getRoomInfo.mockReturnValue(roomInfoMock12);
    //     helperService.addCoords.mockImplementation((coords, direction) => ({
    //         x: coords.x + direction.x,
    //         y: coords.y + direction.y,
    //     }));
    //     helperService.isValidCoord.mockReturnValue(true);
    //     helperService.isTileDoor.mockReturnValue(true);

    //     const actions = movementService.processValidActions(ROOM_ID, PLAYER_ID);

    //     expect(actions.length).toBeGreaterThan(0);
    // });

    it('should update player movement correctly by subtracting the cost', () => {
        const initialMovement = 10;
        const movementCost = 3;
        const roomInfoMock13 = {
            getPlayerAttributes: jest.fn().mockReturnValue({ movement: initialMovement }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock13);
        movementService['updateRemainingMovement'](roomInfoMock13, PLAYER_ID, movementCost);
        expect(roomInfoMock13.getPlayerAttributes).toHaveBeenCalledWith(PLAYER_ID);
        expect(roomInfoMock13.getPlayerAttributes(PLAYER_ID).movement).toBe(initialMovement - movementCost);
    });

    it('should update the player position on the board', () => {
        const currentPos: Coords = { x: 1, y: 1 };
        const newPos: Coords = { x: 2, y: 2 };

        const roomInfoMock14 = {
            getPlayerCoords: jest.fn().mockReturnValue({ current: currentPos }),
            getBoardTile: jest.fn().mockReturnValue({ playerId: null }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock14);
        movementService['updatePlayerBoardPos'](roomInfoMock14, PLAYER_ID, newPos);

        expect(roomInfoMock14.getBoardTile).toHaveBeenCalledWith(currentPos);
        expect(roomInfoMock14.getBoardTile).toHaveBeenCalledWith(newPos);
        expect(roomInfoMock14.getBoardTile(newPos).playerId).toBe(PLAYER_ID);
    });

    it('should return null if the direction is invalid in validateDjikstraDirection', () => {
        const currentMove: ValidMove = { coords: { x: 1, y: 1 }, cost: 0, previous: { x: 0, y: 0 } };
        const direction: Coords = { x: 1, y: 0 };
        const roomInfoMock15 = {
            getBoardTile: jest.fn().mockReturnValue({ playerId: 'anotherPlayer', type: TileType.BASE, item: ItemType.NONE }),
            boardSize: { x: 5, y: 5 },
        } as unknown as jest.Mocked<RoomInfo>;

        helperService.isValidCoord.mockReturnValue(true);

        const result = movementService['validateDjikstraDirection'](currentMove, direction, roomInfoMock15);
        expect(result).toBeNull();
    });

    it('should return valid move if direction is valid in validateDjikstraDirection', () => {
        const currentMove: ValidMove = { coords: { x: 1, y: 1 }, cost: 0, previous: { x: 0, y: 0 } };
        const direction: Coords = { x: 1, y: 0 };
        const roomInfoMock16 = {
            getBoardTile: jest.fn().mockReturnValue({ type: TileType.BASE, item: ItemType.NONE }),
            boardSize: { x: 5, y: 5 },
            TurnData: {
                moves: {
                    // eslint-disable-next-line @typescript-eslint/naming-convention
                    '1,1': { coords: { x: 1, y: 1 }, cost: 0, previous: null },
                },
            },
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
        } as unknown as jest.Mocked<RoomInfo>;

        helperService.isValidCoord.mockReturnValue(true);
        helperService.addCoords = jest.fn().mockReturnValue({ x: 2, y: 1 });

        const result = movementService['validateDjikstraDirection'](currentMove, direction, roomInfoMock16);
        expect(result).toEqual({
            coords: { x: 2, y: 1 },
            cost: 1,
            previous: { x: 1, y: 1 }
        });
    });

    it('should return null if newCoords are not valid', () => {
        const currentMove: ValidMove = { coords: { x: 1, y: 1 }, cost: 0, previous: { x: 0, y: 0 } };
        const direction: Coords = { x: 1, y: 0 };
        helperService.isValidCoord = jest.fn().mockReturnValue(false);

        const roomInfoMock17 = {
            getBoardTile: jest.fn().mockReturnValue({ type: 'BASE', item: 'NONE' }),
            boardSize: { x: 5, y: 5 },
            TurnData: { moves: {} },
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
            getPlayerAttributes: jest.fn().mockReturnValue({ action: 1 }),
        } as unknown as jest.Mocked<RoomInfo>;

        const result = movementService['validateDjikstraDirection'](currentMove, direction, roomInfoMock17);
        expect(result).toBeNull();
    });

    it('should correctly add valid moves to roomInfo.TurnData.moves', () => {
        const startCoords = { x: 1, y: 1 };
        const currentMove: ValidMove = { coords: startCoords, cost: 0 };
        const pq = new fastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);
        pq.add(currentMove);

        const roomInfoMock18 = {
            TurnData: { moves: {} },
            getBoardTile: jest.fn().mockReturnValue({ type: TileType.BASE, playerId: undefined }),
            boardSize: { x: 5, y: 5 },
        } as unknown as jest.Mocked<RoomInfo>;

        helperService.isValidCoord.mockReturnValue(true);
        helperService.addCoords.mockImplementation((coords, direction) => ({
            x: coords.x + direction.x,
            y: coords.y + direction.y,
        }));
        helperService.toString.mockImplementation((coords) => `${coords.x},${coords.y}`);

        movementService['moveDjikstra'](pq, 2, roomInfoMock18);
        const expectedKey = '2,1';
        expect(roomInfoMock18.TurnData.moves[expectedKey]).toEqual({
            coords: { x: 2, y: 1 },
            cost: 1,
            previous: { x: 1, y: 1 },
        });

        Object.values(roomInfoMock18.TurnData.moves).forEach((move) => {
            expect(move.cost).toBeGreaterThanOrEqual(0);
        });
    });

    it('should return player to nearest free spawn', () => {
        const roomInfoMock24 = {
            getPlayerData: jest.fn().mockReturnValue({
                coords: { current: { x: 5, y: 5 }, init: { x: 1, y: 1 } },
                player: { avatar: 'test-avatar' }
            }),
            getBoardTile: jest.fn()
                .mockImplementationOnce(() => ({ type: TileType.BASE, playerId: PLAYER_ID }))
                .mockImplementationOnce(() => ({}))
                .mockImplementationOnce(() => ({}))
                .mockImplementationOnce(() => ({ type: TileType.BASE, playerId: PLAYER_ID })),
            emitToRoom: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        const findNearestFreeSpotMock = jest.spyOn(movementService, 'findNearestFreeSpot' as any)
            .mockReturnValue({ x: 2, y: 2 });

        movementService.returnPlayerToSpawn(roomInfoMock24, PLAYER_ID);

        expect(roomInfoMock24.getBoardTile).toHaveBeenCalledWith({ x: 5, y: 5 });
        expect(roomInfoMock24.getBoardTile({ x: 5, y: 5 }).playerId).toBeUndefined();

        expect(roomInfoMock24.getBoardTile).toHaveBeenCalledWith({ x: 2, y: 2 });
        expect(roomInfoMock24.getBoardTile({ x: 2, y: 2 }).playerId).toBe(PLAYER_ID);

        expect(roomInfoMock24.emitToRoom).toHaveBeenCalledWith(SocketEvent.WarpPlayer, {
            avatar: 'test-avatar',
            coords: { x: 2, y: 2 }
        });
        findNearestFreeSpotMock.mockRestore();
    });

    it('should return true and warp player if the warp request is valid', () => {
        const ids: GameIds = { room: 'room-123', player: 'player-1' };
        const targetCoords: Coords = { x: 3, y: 3 };

        const roomInfoMockAlt = {
            isDebug: true,
            currentTurn: 0,
            turnOrder: ['player-1', 'player-2'],
            getBoardTile: jest.fn()
                .mockReturnValueOnce({ playerId: null })
                .mockReturnValueOnce({ playerId: null })
                .mockReturnValueOnce({})
                .mockReturnValueOnce({ playerId: 'player-1' }),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
            getPlayer: jest.fn().mockReturnValue({ avatar: 'test-avatar' }),
            emitToRoom: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        const helperServiceMock = {
            isGameTileFree: jest.fn().mockReturnValue(true),
        };

        const roomServiceMock = {
            getRoomInfo: jest.fn().mockReturnValue(roomInfoMockAlt),
        };

        const movementService3 = new CharacterMovementService(
            roomServiceMock as any,
            helperServiceMock as any,
            combatService as any
        );

        const result = movementService3.warpRequest(ids, targetCoords);

        expect(result).toBe(true);

        expect(roomInfoMockAlt.getPlayerCoords).toHaveBeenCalledWith('player-1');
        expect(roomInfoMockAlt.getPlayerCoords('player-1').current).toEqual(targetCoords);

        expect(roomInfoMockAlt.getBoardTile).toHaveBeenCalledWith({ x: 1, y: 1 });
        expect(roomInfoMockAlt.getBoardTile({ x: 1, y: 1 }).playerId).toBeUndefined();

        expect(roomInfoMockAlt.getBoardTile).toHaveBeenCalledWith(targetCoords);
        expect(roomInfoMockAlt.getBoardTile(targetCoords).playerId).toBe('player-1');

        expect(roomInfoMockAlt.emitToRoom).toHaveBeenCalledWith(SocketEvent.WarpPlayer, {
            avatar: 'test-avatar',
            coords: { x: 3, y: 3 },
        });
    });

    it('should return false if room is not in debug mode', () => {
        const ids: GameIds = { room: 'room-1', player: 'player-1' };
        const coords: Coords = { x: 5, y: 5 };

        const roomInfoMock20 = {
            isDebug: false,
            getBoardTile: jest.fn().mockReturnValue({ playerId: null }),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
            turnOrder: ['player-1'],
            currentTurn: 0,
            emitToRoom: jest.fn(),
            getPlayer: jest.fn().mockReturnValue({ avatar: 'test-avatar' }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock20);
        const result = movementService.warpRequest(ids, coords);

        expect(result).toBe(false);
    });

    it('should return false if current turn is not the player\'s turn', () => {
        const ids: GameIds = { room: 'room-1', player: 'player-2' };
        const coords: Coords = { x: 5, y: 5 };

        const roomInfoMock21 = {
            isDebug: true,
            getBoardTile: jest.fn().mockReturnValue({ playerId: null }),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
            turnOrder: ['player-1'],
            currentTurn: 0,
            emitToRoom: jest.fn(),
            getPlayer: jest.fn().mockReturnValue({ avatar: 'test-avatar' }),
        } as unknown as jest.Mocked<RoomInfo>;
        roomService.getRoomInfo.mockReturnValue(roomInfoMock21);
        const result = movementService.warpRequest(ids, coords);
        expect(result).toBe(false);
    });

    it('should find the nearest free spot', () => {
        const roomInfoMock26 = {
            boardSize: { width: 10, height: 10 },
            getBoardTile: jest.fn()
                .mockReturnValueOnce({ playerId: 'player-1' })
                .mockReturnValueOnce({ playerId: null })
                .mockReturnValueOnce({ playerId: null }),
            isDebug: true,
        } as unknown as jest.Mocked<RoomInfo>;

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

        const result = newMovementService['findNearestFreeSpot'](roomInfoMock26, coords, playerId);
        expect(result).toEqual({ x: 1, y: 0 });
    });

    it('should return null if no free spot is found', () => {
        const THREE = 3;
        const roomInfoMock27 = {
            boardSize: { width: 10, height: 10 },
            getBoardTile: jest.fn()
                .mockReturnValueOnce({ playerId: 'player-1' })
                .mockReturnValueOnce({ playerId: 'player-1' })
                .mockReturnValueOnce({ playerId: 'player-1' }),
            isDebug: true,
        } as unknown as jest.Mocked<RoomInfo>;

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

        const result = movementService2['findNearestFreeSpot'](roomInfoMock27, coords, playerId);
        expect(result).toBeNull();

        spyOnFastPriorityQueue.mockRestore();
    });
    it('should skip already visited positions when finding nearest free spot', () => {
        const startPosition = { x: 1, y: 1 };  // Renommé de coords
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

        const testRoomInfo5 = {  // Renommé de roomInfoMock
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
                }),
            emitToPlayer: jest.fn(),
            getPlayer: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        const newMovementService = new CharacterMovementService(
            roomService,
            helperServiceMock as any,
            combatService
        );

        const result = newMovementService['findNearestFreeSpot'](testRoomInfo5, startPosition, PLAYER_ID);
        expect(result).toBeDefined();
    });

    it('should return empty path if no valid move is found', () => {
        const targetPosition = { x: 3, y: 3 };  // Renommé de coords
        const testRoomInfo6 = {  // Renommé de roomInfoMock
            TurnData: { moves: {} },
            getBoardTile: jest.fn(),
            emitToPlayer: jest.fn(),
            getPlayer: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(testRoomInfo6);
        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, targetPosition);
        expect(result).toEqual([]);
    });

    it('should handle movement with item pickup', () => {
        const startCoords = { x: 0, y: 0 };
        const midCoords = { x: 1, y: 0 };
        const endCoords = { x: 2, y: 0 };

        const validMove = {
            coords: endCoords,
            cost: 2,
            previous: midCoords
        };

        const testRoomInfo7 = {
            TurnData: {
                moves: {
                    movePos2x0y: validMove  // Renommé en format camelCase
                }
            },
            getBoardTile: jest.fn()
                .mockImplementation((pos: Coords) => {
                    if (pos.x === 0 && pos.y === 0) {
                        return { playerId: 'test-player', item: ItemType.NONE, type: TileType.BASE };
                    }
                    if (pos.x === 1 && pos.y === 0) {
                        return { playerId: null, item: ItemType.FUNCTION1, type: TileType.BASE };
                    }
                    return { playerId: null, item: ItemType.NONE, type: TileType.BASE };
                }),
            emitToPlayer: jest.fn(),
            getPlayer: jest.fn(),
            getPlayerCoords: jest.fn().mockReturnValue({ current: startCoords }),
            updatePlayerBoardPos: jest.fn(),
            getPlayerAttributes: jest.fn().mockReturnValue({ movement: 5 }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(testRoomInfo7);
        helperService.reconstructPath.mockReturnValue([startCoords, midCoords]);

        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, endCoords);

        expect(result).toEqual([startCoords, midCoords]);
        expect(testRoomInfo7.emitToPlayer).toHaveBeenCalled();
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

        const testRoomInfo8 = {  // Renommé de roomInfoMock
            TurnData: {
                moves: {
                    movePos2x0y: validMove  // Renommé en format camelCase
                }
            },
            getBoardTile: jest.fn().mockReturnValue({ item: ItemType.NONE }),
            emitToPlayer: jest.fn(),
            getPlayer: jest.fn(),
            getPlayerCoords: jest.fn().mockReturnValue({ current: startCoords }),
            updatePlayerBoardPos: jest.fn(),
            getPlayerAttributes: jest.fn().mockReturnValue({ movement: 5 }),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(testRoomInfo8);
        helperService.reconstructPath.mockReturnValue(fullPath);

        const result = movementService.movePlayer(ROOM_ID, PLAYER_ID, endCoords);

        expect(result).toEqual(fullPath);
        expect(testRoomInfo8.emitToPlayer).toHaveBeenCalled();
    });
    it('should add valid action tiles around player based on conditions', () => {
        const testRoomInfo9 = {
            boardSize: { x: 10, y: 10 },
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
        } as unknown as jest.Mocked<RoomInfo>;

        const directionsArray = [
            { x: 1, y: 0 }, { x: 0, y: 1 },
            { x: -1, y: 0 }, { x: 0, y: -1 }
        ];

        jest.spyOn(Object, 'values').mockReturnValue(directionsArray);

        testRoomInfo9.getBoardTile.mockImplementation((coords) => {
            const tileMap = {
                posX6Y5: { playerId: 'enemy', type: TileType.BASE },
                posX5Y6: { playerId: null, type: TileType.DOOR },
                posX4Y5: { playerId: null, type: TileType.BASE },
                posX5Y4: { playerId: null, type: TileType.BASE },
            };
            const key = `posX${coords.x}Y${coords.y}`;
            return tileMap[key] || { playerId: null, type: TileType.BASE };
        });

        roomService.getRoomInfo.mockReturnValue(testRoomInfo9);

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
});
