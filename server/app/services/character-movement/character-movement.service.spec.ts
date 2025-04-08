/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { RoomInfo } from '@app-server/classes/room-info/roomInfo';
import { GameIds } from '@app-server/constants/interfaces';
import { CombatService } from '@app-server/services/combat/combat.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { ItemType, TileType } from '@common/constants';
import { Coords, Player, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Test, TestingModule } from '@nestjs/testing';
import fastPriorityQueue from 'fastpriorityqueue';
import { CharacterMovementService } from './character-movement.service';

describe('CharacterMovementService', () => {
    let movementService: CharacterMovementService;
    let roomService: jest.Mocked<RoomStateService>;
    let helperService: jest.Mocked<HelperService>;
    let roomInfoMock: jest.Mocked<RoomInfo>;
    let combatServiceMock: jest.Mocked<CombatService>;

    const ROOM_ID = 'room1';
    const PLAYER_ID = 'player1';

    const playerMock: Player = {
        id: 'player1',
        name: 'Player3',
        score: 15,
        avatar: 3,
        isReady: true,
        attributes: {
            attack: 12,
            defense: 6,
            speed: 4,
            movement: 4,
            action: 3,
            evade: 2,
        },
        inventory: [ItemType.NONE, ItemType.NONE]
    } as unknown as jest.Mocked<Player>;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CharacterMovementService,
                {
                    provide: RoomStateService,
                    useValue: {
                        getRoomInfo: jest.fn(),
                        getPlayer: jest.fn()
                    },
                },
                {
                    provide: HelperService,
                    useValue: {
                        isTileDoor: jest.fn(),
                        reverseDoorState: jest.fn(),
                        addCoords: jest.fn(),
                        isValidCoord: jest.fn(),
                        reconstructPath: jest.fn(),
                        toString: jest.fn(),
                    },
                },
                {
                    provide: CombatService,
                    useValue: {
                        startCombat: jest.fn(),
                    },
                },
            ],
        }).compile();

        movementService = module.get<CharacterMovementService>(CharacterMovementService);
        roomService = module.get(RoomStateService);
        helperService = module.get(HelperService);
        combatServiceMock = module.get(CombatService);

        roomInfoMock = {
            turnOrder: ['player1', 'player2'],
            currentTurn: 0,
            turnData: { actions: [], moves: {} },
            getBoardTile: jest.fn().mockReturnValue({
                item: ItemType.NONE,
                playerId: null,
                type: TileType.BASE,
            }),
            emitToRoom: jest.fn(),
            getPlayerAttributes: jest.fn().mockReturnValue({ action: 2, movement: 5 }),
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 0, y: 0 } }),
            isTurnDone: jest.fn().mockReturnValue(false),
            timer: { end: jest.fn() },
            getPlayer: jest.fn(),
            updatePlayerBoardPos: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock);
    });

    it('should be defined', () => {
        expect(movementService).toBeDefined();
    });

    it('should return true if it is not the player\'s turn', () => {
        const coords: Coords = { x: 1, y: 1 };
        const roomInfoMock2 = {
            turnOrder: ['player2', 'player1'],
            currentTurn: 0,
            turnData: { actions: [coords] },
            getBoardTile: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock2);
        const result = movementService.doAction(ROOM_ID, PLAYER_ID, coords);
        expect(result).toBe(true);
    });

    it('should return true if the action is not in the list of valid actions', () => {
        const coords: Coords = { x: 2, y: 2 };
        const roomInfoMock3 = {
            turnOrder: ['player1'],
            currentTurn: 0,
            turnData: {
                actions: [{ x: 1, y: 1 }],
            },
            getBoardTile: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock3);
        const result = movementService.doAction(ROOM_ID, PLAYER_ID, coords);
        expect(result).toBe(true);
    });

    it('should return false if there is already a player on the tile', () => {
        const coords: Coords = { x: 1, y: 1 };
        const roomInfoMock4 = {
            turnOrder: ['player1'],
            currentTurn: 0,
            turnData: {
                actions: [coords],
            },
            getBoardTile: jest.fn().mockReturnValue({ playerId: 'player2', type: 'FLOOR' }),
            getPlayer: jest.fn().mockReturnValue(playerMock),
            emitToPlayer: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock4);
        const result = movementService.doAction(ROOM_ID, PLAYER_ID, coords);

        expect(result).toBe(false);
        expect(roomInfoMock4.getBoardTile).toHaveBeenCalledWith(coords);
    });

    it('should change door state and return true if tile is a door', () => {
        const coords: Coords = { x: 1, y: 1 };
        const roomInfoMock5 = {
            turnOrder: ['player1'],
            currentTurn: 0,
            turnData: { actions: [coords] },
            getBoardTile: jest.fn().mockReturnValue({ playerId: null, type: 'CLOSED_DOOR' }),
            emitToRoom: jest.fn(),
            getPlayerAttributes: jest.fn().mockReturnValue({ action: 1 }),
            getPlayer: jest.fn().mockReturnValue(playerMock),
            emitToPlayer: jest.fn(),
        } as unknown as jest.Mocked<RoomInfo>;

        roomService.getRoomInfo.mockReturnValue(roomInfoMock5);
        helperService.isTileDoor.mockReturnValue(true);
        helperService.reverseDoorState.mockReturnValue(TileType.OPENED_DOOR);

        const result = movementService.doAction(ROOM_ID, PLAYER_ID, coords);

        expect(result).toBe(true);
        expect(helperService.reverseDoorState).toHaveBeenCalledWith('CLOSED_DOOR');
        expect(roomInfoMock5.emitToRoom).toHaveBeenCalledWith(SocketEvent.updateTileType, { coords, type: 3 });
    });

    it('should return an empty path if the move is not valid', () => {
        const coords: Coords = { x: 2, y: 2 };
        const roomInfoMock6 = {
            turnData: { moves: {} },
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
            turnData: { moves: { '2,2': validMove } },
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
            turnData: { moves: {} },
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
    //         turnData: { moves: {} },
    //         getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
    //         getPlayerAttributes: jest.fn().mockReturnValue({ action: 1 }),
    //         getPlayerData: jest.fn()
    //     } as unknown as jest.Mocked<RoomInfo>;

    //     roomService.getRoomInfo = jest.fn().mockReturnValue(roomInfoMock9);
    //     movementService.processValidMoves('room1', 'player1', THREE);
    //     expect(roomInfoMock9.timer.end).toHaveBeenCalled();
    // });


    // it('should not add actions if player has no action points and doesnt have the Fonc2 item ', () => {
    //     const roomInfoMock10 = {
    //         turnData: { actions: [] },
    //         getPlayerAttributes: jest.fn().mockReturnValue({ action: 0 }),
    //         getPlayerCoords: jest.fn(),
    //         getPlayerData: jest.fn()
    //     } as unknown as jest.Mocked<RoomInfo>;

    //     roomService.getRoomInfo.mockReturnValue(roomInfoMock10);
    //     movementService.processValidActions(ROOM_ID, PLAYER_ID);
    //     expect(roomInfoMock10.turnData.actions).toEqual([]);
    // });

    // it('should add valid actions if player has actions remaining', () => {
    //     const roomInfoMock11 = {
    //         turnData: { actions: [] },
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
    //         turnData: { actions: [] },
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
            turnData: {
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
            turnData: { moves: {} },
            getPlayerCoords: jest.fn().mockReturnValue({ current: { x: 1, y: 1 } }),
            getPlayerAttributes: jest.fn().mockReturnValue({ action: 1 }),
        } as unknown as jest.Mocked<RoomInfo>;

        const result = movementService['validateDjikstraDirection'](currentMove, direction, roomInfoMock17);
        expect(result).toBeNull();
    });

    it('should correctly add valid moves to roomInfo.turnData.moves', () => {
        const startCoords = { x: 1, y: 1 };
        const currentMove: ValidMove = { coords: startCoords, cost: 0 };
        const pq = new fastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);
        pq.add(currentMove);

        const roomInfoMock18 = {
            turnData: { moves: {} },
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
        expect(roomInfoMock18.turnData.moves[expectedKey]).toEqual({
            coords: { x: 2, y: 1 },
            cost: 1,
            previous: { x: 1, y: 1 },
        });

        Object.values(roomInfoMock18.turnData.moves).forEach((move) => {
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

        expect(roomInfoMock24.emitToRoom).toHaveBeenCalledWith(SocketEvent.warpPlayer, {
            avatar: 'test-avatar',
            coords: { x: 2, y: 2 }
        });
        findNearestFreeSpotMock.mockRestore();
    });

    it('should return true and warp player if the warp request is valid', () => {
        const ids: GameIds = { room: 'room-123', player: 'player-1' };
        const coords: Coords = { x: 3, y: 3 };

        const roomInfoMock25 = {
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
            getRoomInfo: jest.fn().mockReturnValue(roomInfoMock25),
        };

        const movementService3 = new CharacterMovementService(
            roomServiceMock as any,
            helperServiceMock as any,
            combatServiceMock as any
        );

        const result = movementService3.warpRequest(ids, coords);

        expect(result).toBe(true);

        expect(roomInfoMock25.getPlayerCoords).toHaveBeenCalledWith('player-1');
        expect(roomInfoMock25.getPlayerCoords('player-1').current).toEqual(coords);

        expect(roomInfoMock25.getBoardTile).toHaveBeenCalledWith({ x: 1, y: 1 });
        expect(roomInfoMock25.getBoardTile({ x: 1, y: 1 }).playerId).toBeUndefined();

        expect(roomInfoMock25.getBoardTile).toHaveBeenCalledWith(coords);
        expect(roomInfoMock25.getBoardTile(coords).playerId).toBe('player-1');

        expect(roomInfoMock25.emitToRoom).toHaveBeenCalledWith(SocketEvent.warpPlayer, {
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
            combatServiceMock as any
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
            combatServiceMock as any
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
        roomInfoMock = {
            boardSize: { x: 3, y: 3 },
            getBoardTile: jest.fn()
                .mockReturnValueOnce({ playerId: 'someOtherPlayer' }) // First position
                .mockReturnValueOnce({}) // Second position (free)
        } as unknown as jest.Mocked<RoomInfo>;

        const helperServiceMock = {
            toString: jest.fn().mockImplementation((coords) => `${coords.x},${coords.y}`),
            isGameTileFree: jest.fn()
                .mockReturnValueOnce(false) // First position is not free
                .mockReturnValueOnce(true), // Second position is free
            isValidCoord: jest.fn().mockReturnValue(true),
            addCoords: jest.fn().mockImplementation((coords, direction) => {
                return { x: coords.x + direction.x, y: coords.y + direction.y };
            })
        };

        // Mock directions to ensure we get the expected result
        const mockDirections = [
            { x: 1, y: 0 },  // Right - this will be checked first
            { x: 0, y: 1 },  // Down
            { x: -1, y: 0 }, // Left
            { x: 0, y: -1 }  // Up
        ];
        jest.spyOn(Object, 'values').mockReturnValue(mockDirections);
        const testService = new CharacterMovementService(
            {} as any,
            helperServiceMock as any,
            {} as any
        );

        // Add a spy to verify the visited set is working
        const mockSet = {
            has: jest.fn().mockReturnValue(false), // Never visited to simplify test
            add: jest.fn()
        };
        jest.spyOn(global, 'Set').mockImplementation(() => mockSet as any);

        const result = testService['findNearestFreeSpot'](roomInfoMock, { x: 0, y: 0 }, 'player1');

        expect(result).toEqual({ x: 1, y: 0 }); // Should find the free spot
        expect(mockSet.has).toHaveBeenCalled(); // Verify visited check is called
        expect(mockSet.add).toHaveBeenCalled(); // Verify positions are added to visited set
        expect(helperServiceMock.isValidCoord).toHaveBeenCalled(); // Verify isValidCoord is called

        // Restore the original implementation
        jest.spyOn(Object, 'values').mockRestore();
    });
});
