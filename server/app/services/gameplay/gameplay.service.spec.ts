/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { Timer } from '@app-server/classes/timer/timer';
import { GameEvents } from '@app-server/constants/enums';
import { GameBoardTile, PlayerData } from '@app-server/constants/interfaces';
import { CharacterMovementService } from '@app-server/services/character-movement/character-movement.service';
import { CombatService } from '@app-server/services/combat/combat.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { ItemService } from '@app-server/services/item/item.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { DiceOption, GameMode, ItemType, TileType } from '@common/enums';
import { Coords, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { GameplayService } from './gameplay.service';

describe('GameplayService', () => {
    let gameplayService: GameplayService;
    let roomService: jest.Mocked<RoomStateService>;
    let movementService: jest.Mocked<CharacterMovementService>;
    let combatService: jest.Mocked<CombatService>;

    const server = new Server();
    const RANDOM_VALUE = 0.6;
    const SPEED = 5;

    const basePlayer: Omit<Player, 'name' | 'score' | 'avatar' | 'attributes'> = {
        isOrganizer: false,
        isVirtual: false,
        isReady: false,
        isPlaying: true,
        isWinner: false,
        isActive: false,
        inventory: [ItemType.NONE, ItemType.NONE]
    };

    const baseAttributes: Omit<Player['attributes'], 'attack' | 'defense' | 'speed' | 'movement' | 'action' | 'evade'> = {
        health: 100,
        maxHealth: 100,
        d4: DiceOption.ATTACK,
        d6: DiceOption.DEFENSE,
    };

    const player: Player = {
        ...basePlayer,
        name: 'Player1',
        score: 0,
        avatar: 1,
        attributes: {
            ...baseAttributes,
            attack: 10,
            defense: 5,
            speed: 7,
            movement: 3,
            action: 2,
            evade: 1,
        },
    };

    const player2: Player = {
        ...basePlayer,
        name: 'Player2',
        score: 15,
        avatar: 2,
        isReady: true,
        attributes: {
            ...baseAttributes,
            attack: 12,
            defense: 6,
            speed: 7,
            movement: 4,
            action: 3,
            evade: 2,
        },
    };

    const player3: Player = {
        ...basePlayer,
        name: 'Player3',
        score: 15,
        avatar: 3,
        isReady: true,
        attributes: {
            ...baseAttributes,
            attack: 12,
            defense: 6,
            speed: 4,
            movement: 4,
            action: 3,
            evade: 2,
        },
    };

    const roomInfoMock2: RoomInfo = {
        maxPlayers: 4,
        joinedPlayers: 2,
        isStarted: false,
        isLocked: false,
        boardSize: 'SMALL',
        currentTurn: 1,
        gameMode: 'CLASSIC' as GameMode,
        timer: new Timer(server, 'roomId'),
        turnOrder: ['player1', 'player2'],
        combatOrder: [player, player2],
        players: {
            player1: { player },
            player2: { player: player2 },
        },
        board: [
            [{
                type: TileType.BASE,
                item: ItemType.NONE,
                playerId: 'player1',
            }, {
                type: TileType.BASE,
                item: ItemType.NONE,
                playerId: 'player2'
            }],
            [{
                type: TileType.BASE,
                item: ItemType.NONE
            }, {
                type: TileType.BASE,
                item: ItemType.NONE
            }],
        ],
        isFull: jest.fn().mockReturnValue(false),
        hasMinPlayers: jest.fn().mockReturnValue(true),
        setPlayer: jest.fn(),
        removePlayer: jest.fn(),
        getPlayerList: jest.fn().mockReturnValue([player, player2]),
        getBoardTile: jest.fn(),
        getPlayer: jest.fn(),
        getPlayerCoords: jest.fn(),
        getPlayerAttributes: jest.fn(),
        playerCount: 2,
        getPlayerData: jest.fn(),
        getActivePlayerIds: jest.fn()
    } as unknown as RoomInfo;

    const roomInfoMock3: RoomInfo = {
        ...roomInfoMock2,
        currentTurn: 0,
        turnOrder: ['player1', 'player2', 'player3'],
        getPlayer: jest.fn((id) => ({
            player,
            player2,
            player3,
        }[id])),
        playerCount: 3,
        players: {
            player1: { player },
            player2: { player: player2 },
            player3: { player: player3 }
        },
        isFull: jest.fn().mockReturnValue(false),
        hasMinPlayers: jest.fn().mockReturnValue(true),
        setPlayer: jest.fn(),
        removePlayer: jest.fn(),
        getPlayerList: jest.fn().mockReturnValue([]),
        getBoardTile: jest.fn(),
        getPlayerCoords: jest.fn(),
        getPlayerAttributes: jest.fn(),
        getPlayerData: jest.fn().mockReturnValue({
            player: {} as any,
            coords: { x: 0, y: 0 } as Coords,
        }),
    } as unknown as RoomInfo;

    jest.mock('@app-server/classes/room-info/room-info', () => ({
        roomInfo: jest.fn().mockImplementation(() => roomInfoMock2),
    }));

    roomInfoMock2.getPlayer = jest.fn().mockImplementation((id: string) => {
        if (id === 'player1') {
            return {
                name: 'Player1',
                score: 0,
                isOrganizer: false,
                isVirtual: false,
                isReady: true,
                isPlaying: false,
                isWinner: false,
                isActive: false,
                attributes: { movement: 0, speed: 3, attack: 0, defense: 0, health: 0, maxHealth: 0, action: 0, evade: 0, d4: 0, d6: 0 }
            };
        } else if (id === 'player2') {
            return {
                name: 'Player2',
                score: 10,
                isOrganizer: false,
                isVirtual: false,
                isReady: true,
                isPlaying: true,
                isActive: false,
                isWinner: false,
                attributes: { movement: 0, speed: 5, attack: 0, defense: 0, health: 0, maxHealth: 0, action: 0, evade: 0, d4: 0, d6: 0 }
            };
        }
        return null;
    });

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayService,
                {
                    provide: RoomStateService,
                    useValue: {
                        createRoom: jest.fn(),
                        getRoomInfo: jest.fn().mockResolvedValue(roomInfoMock2 as RoomInfo),
                        deleteRoom: jest.fn(),
                        deleteRoomCheck: jest.fn()
                    },
                },
                {
                    provide: HelperService,
                    useValue: {
                        shuffleArray: jest.fn(),
                    },
                },
                {
                    provide: CharacterMovementService,
                    useValue: {
                        movePlayer: jest.fn(),
                        processValidMoves: jest.fn(),
                        returnPlayerToSpawn: jest.fn(),
                        warpRequest: jest.fn(),
                        doAction: jest.fn()
                    },
                },
                {
                    provide: EventEmitter2,
                    useValue: { emit: jest.fn() },
                },
                {
                    provide: CombatService,
                    useValue: {
                        combattantLeft: jest.fn(),
                        evadeAttempt: jest.fn(),
                        attackAttempt: jest.fn()
                    },
                },
                {
                    provide: ItemService,
                    useValue: {
                        handleItemsDrop: jest.fn(),
                        handleCondItemEffect: jest.fn()
                    },
                }
            ],
        }).compile();

        gameplayService = module.get<GameplayService>(GameplayService);
        roomService = module.get(RoomStateService);
        movementService = module.get(CharacterMovementService);
        combatService = module.get(CombatService);
    });

    it('should be defined', () => {
        expect(gameplayService).toBeDefined();
    });

    it('should fetch the room information and the players', async () => {
        const ids = { room: 'room1', player: 'player1' };
        const mockRoom = {
            ...roomInfoMock2,
            getPlayer: jest.fn().mockReturnValue({
                id: 'player1',
                isWinner: false,
            })
        } as unknown as RoomInfo;

        roomService.getRoomInfo.mockReturnValue(mockRoom);
        await gameplayService.killPlayer(ids);

        expect(roomService.getRoomInfo).toHaveBeenCalledWith('room1');
        expect(mockRoom.getPlayer).toHaveBeenCalledWith('player1');
    });

    describe('killPlayer', () => {
        it('should invalidate player turn if it is not his turn', async () => {
            const ids = { room: 'room1', player: 'player1' };
            const roomInfoMock = {
                turnOrder: ['player1', 'player2', 'player3'],
                currentTurn: 0,
                combatOrder: [player, player2],
                getPlayer: jest.fn().mockReturnValue({ id: 'player1' }),
            } as unknown as RoomInfo;
            roomService.getRoomInfo.mockReturnValue(roomInfoMock);
            const invalidatePlayerTurnMock = jest.spyOn(gameplayService, 'invalidatePlayerTurn' as any).mockImplementation(jest.fn());
            await gameplayService.killPlayer(ids);
            expect(invalidatePlayerTurnMock).toHaveBeenCalledWith(roomInfoMock.getPlayer('player1'));
        });

        it('should not invalidate player turn if it is not his turn', async () => {
            const ids = { room: 'room1', player: 'player2' };
            const roomInfoMock = {
                turnOrder: ['player1', 'player2', 'player3'],
                currentTurn: 0,
                combatOrder: [player, player2],
                getPlayer: jest.fn().mockReturnValue({ id: 'player2' }),
            } as unknown as RoomInfo;
            roomService.getRoomInfo.mockReturnValue(roomInfoMock);
            const invalidatePlayerTurnMock = jest.spyOn(gameplayService, 'invalidatePlayerTurn' as any).mockImplementation(jest.fn());
            await gameplayService.killPlayer(ids);
            expect(invalidatePlayerTurnMock).not.toHaveBeenCalled();
        });
    });

    describe('kickLastPlayer', () => {
        it('should sens a message to the player and remove him from the room', () => {
            const roomInfo = {
                id: 'room1',
                emitToPlayer: jest.fn()
            } as unknown as RoomInfo;

            const server4 = { sockets: { sockets: new Map([['player1', { leave: jest.fn(), data: { roomId: 'room1' } }]]) } } as unknown as Server;

            gameplayService['kickLastPlayer'](roomInfo, 'player1', server4);

            expect(roomInfo.emitToPlayer).toHaveBeenCalledWith(
                SocketEvent.KickedFromGame,
                expect.objectContaining({ title: expect.any(String), errors: expect.any(Array) }),
                'player1'
            );
            expect(server4.sockets.sockets.get('player1')?.leave).toHaveBeenCalledWith('room1');
            expect(server4.sockets.sockets.get('player1')?.data.roomId).toBeUndefined();
        });
    });

    describe('updatePlayerLeaving', () => {
        it('should handle player leaving correctly', () => {
            const roomInfo = {
                id: 'room1',
                isDebug: true,
                emitToRoom: jest.fn(),
                getBoardTile: jest.fn(() => ({})),
                turnOrder: ['player1'],
                currentTurn: 0
            } as unknown as RoomInfo;

            const leavingPlayerData = {
                player: { isOrganizer: true, avatar: 1, name: 'Player1', inventory: [ItemType.NONE, ItemType.NONE] },
                coords: { current: { x: 0, y: 0 }, init: { x: 1, y: 1 } }
            } as unknown as PlayerData;

            const emitSpy = jest.spyOn(gameplayService['eventEmitter'], 'emit');

            gameplayService['updatePlayerLeaving'](roomInfo, leavingPlayerData);

            expect(roomInfo.isDebug).toBe(false);
            expect(roomInfo.emitToRoom).toHaveBeenCalledTimes(2);
            expect(roomInfo.getBoardTile).toHaveBeenCalledTimes(2);
            expect(emitSpy).toHaveBeenCalledWith(GameEvents.SendData, expect.any(Object));
        });
    });

    describe('finishGame', () => {
        it('should annonce winner and delete the room', () => {
            const roomInfo = {
                winner: 'player1',
                getPlayer: jest.fn(() => ({ name: 'Player1' })),
                getPlayerList: jest.fn(() => [{ id: 'player1', isActive: true }]),
                emitToPlayer: jest.fn(),
            } as unknown as RoomInfo;

            jest.spyOn(roomService, 'getRoomInfo').mockReturnValue(roomInfo);
            jest.spyOn(roomService, 'deleteRoom').mockImplementation();

            gameplayService.finishGame('room1');

            expect(roomInfo.emitToPlayer).toHaveBeenCalledWith(SocketEvent.EndGame, expect.any(Object), 'player1');
            expect(roomService.deleteRoom).toHaveBeenCalledWith('room1');
        });
    });

    describe('warpRequest, evadeAttempt and attackAttempt', () => {
        it('should delegate calls to the corresponding services', () => {
            jest.spyOn(movementService, 'warpRequest').mockReturnValue(true);
            jest.spyOn(combatService, 'evadeAttempt').mockImplementation();
            jest.spyOn(combatService, 'attackAttempt').mockImplementation();

            expect(gameplayService.warpRequest({ room: 'room1', player: 'player1' }, { x: 1, y: 1 })).toBe(true);
            gameplayService.evadeAttempt('room1', 'player1');
            gameplayService.attackAttempt('room1', 'player1');

            expect(movementService.warpRequest).toHaveBeenCalledWith({ room: 'room1', player: 'player1' }, { x: 1, y: 1 });
            expect(combatService.evadeAttempt).toHaveBeenCalledWith('room1', 'player1');
            expect(combatService.attackAttempt).toHaveBeenCalledWith('room1', 'player1');
        });
    });

    describe('handleDisconnect', () => {
        let socket: Socket;
        let server2: Server;

        beforeEach(() => {
            socket = { id: 'player1', data: { roomId: 'room1' }, leave: jest.fn() } as unknown as Socket;
            server2 = { sockets: { sockets: new Map().set('player1', socket) } } as unknown as Server;

            jest.spyOn(roomService, 'getRoomInfo').mockReturnValue(roomInfoMock2);
            jest.spyOn(roomService, 'deleteRoomCheck').mockReturnValue(false);
            jest.spyOn(gameplayService, 'updatePlayerLeaving' as any).mockImplementation();
            jest.spyOn(combatService, 'combattantLeft').mockImplementation();
            jest.spyOn(gameplayService, 'kickLastPlayer' as any).mockImplementation();
        });

        it('should return false if the game has not started', () => {
            roomInfoMock2.isStarted = false;
            const result = gameplayService.handleDisconnect(socket, 'room1', server2);
            expect(result).toBe(false);
        });

        it('should call combattantLeft if the player is in combat', () => {
            roomInfoMock2.isStarted = true;
            jest.spyOn(roomInfoMock2, 'getPlayerData').mockReturnValue(
                {
                    player: { isActive: true, isInCombat: true },
                    coords: { current: { x: 0, y: 0 }, init: { x: 0, y: 0 } }
                } as any);
            gameplayService.handleDisconnect(socket, 'room1', server2);
            expect(combatService.combattantLeft).toHaveBeenCalled();
        });

        it('should kick last player and handle socket leave if the room is deleted', () => {
            const roomId = 'room1';
            const socket2 = { id: 'player1', data: { roomId }, leave: jest.fn() } as unknown as Socket;
            const server3 = {} as Server;
            const roomInfoMock = {
                isStarted: true,
                getActivePlayerIds: jest.fn().mockReturnValue(['player1', 'player2']),
                getPlayerData: jest.fn().mockReturnValue({ player: { isActive: true, isInCombat: false } }),
            } as unknown as RoomInfo;
            const kickLastPlayerMock = jest.spyOn(gameplayService, 'kickLastPlayer' as any).mockImplementation(jest.fn());

            jest.spyOn(roomService, 'getRoomInfo').mockReturnValue(roomInfoMock);
            jest.spyOn(roomService, 'deleteRoomCheck').mockReturnValue(true);
            const result = gameplayService.handleDisconnect(socket2, roomId, server3);
            expect(result).toBe(true);
            expect(socket2.leave).toHaveBeenCalledWith(roomId);
            expect(roomInfoMock.getActivePlayerIds).toHaveBeenCalled();
            expect(kickLastPlayerMock).toHaveBeenCalledWith(roomInfoMock, 'player1', server3);
        });
    });

    it('should skip inactive players and begin the turn for an active player', () => {
        const roomId = 'room1';
        roomInfoMock2.turnOrder = ['player1', 'player2', 'player3'];
        roomInfoMock2.currentTurn = 0;

        const playersState = {
            player1: { isActive: false, attributes: { movement: 0, speed: 5, action: 0 } },
            player2: { isActive: false, attributes: { movement: 0, speed: 5, action: 0 } },
            player3: { isActive: true, attributes: { movement: 0, speed: 5, action: 0 } },
        };

        roomInfoMock2.getPlayer = jest.fn().mockImplementation((id: string) => {
            return playersState[id] || null;
        });

        jest.spyOn(roomService, 'getRoomInfo').mockReturnValue(roomInfoMock2);

        const result = gameplayService.beginTurn(roomId);
        expect(result).toBe('player3');
        expect(playersState['player1'].attributes.movement).toBe(0);
        expect(playersState['player2'].attributes.movement).toBe(0);
        expect(playersState['player3'].attributes.movement).toBe(SPEED);

        expect(playersState['player3'].attributes.movement).toBe(SPEED);
        expect(playersState['player3'].attributes.action).toBe(1);
    });

    it('should begin the next turn for the player', () => {
        const roomId = 'room1';
        roomInfoMock2.turnOrder = ['player1', 'player2'];
        roomInfoMock2.currentTurn = 0;

        const playersState = {
            player1: { isActive: true, attributes: { movement: 0, speed: 5, action: 0 } },
            player2: { isActive: true, attributes: { movement: 0, speed: 5, action: 0 } },
        };

        roomInfoMock2.getPlayer = jest.fn().mockImplementation((id: string) => {
            return playersState[id] || null;
        });

        jest.spyOn(roomService, 'getRoomInfo').mockReturnValue(roomInfoMock2);
        const result = gameplayService.beginTurn(roomId);

        expect(result).toBe('player2');
        expect(playersState['player2'].attributes.movement).toBe(SPEED);
        expect(playersState['player2'].attributes.action).toBe(1);
    });

    it('should start the game and return the correct game state', () => {
        const roomId = 'room1';
        jest.spyOn(gameplayService, 'findTurnOrder' as any).mockImplementation(() => ['player1', 'player2']);
        jest.spyOn(gameplayService, 'selectStartingPos' as any).mockImplementation(() => { return { x: 0, y: 0 }; });
        roomService.getRoomInfo.mockReturnValue(roomInfoMock2);

        const response = gameplayService.startGame(roomId, false);
        response.board.forEach((row) => {
            row.forEach((tile) => {
                expect(tile).not.toHaveProperty('playerId');
            });
        });
        expect(response.avatarPos).toEqual({ x: 0, y: 0 });
        expect(response.boardSize).toBe('SMALL');
        expect(response.gameMode).toBe('CLASSIC');
    });

    it('should call movementService.movePlayer and return the result', () => {
        const roomId = 'room1';
        const socketId = 'socket123';
        const coords: Coords = { x: 2, y: 3 };
        const expectedResult: Coords[] = [{ x: 3, y: 3 }, { x: 2, y: 4 }];

        movementService.movePlayer.mockReturnValue(expectedResult);
        const result = gameplayService.movePlayer(roomId, socketId, coords);

        expect(movementService.movePlayer).toHaveBeenCalledWith(roomId, socketId, coords);
        expect(result).toEqual(expectedResult);
    });

    it('should call movementService.processValidMoves with the correct parameters', () => {
        const roomId = 'room1';
        const playerId = 'player1';
        const movement = 5;

        gameplayService.processValidMoves(roomId, playerId, movement);
        expect(movementService.processValidMoves).toHaveBeenCalledWith(roomId, playerId, movement);
    });

    it('should sort players by speed and randomize order for equal speed', () => {
        roomService.getRoomInfo.mockReturnValue(roomInfoMock3);
        const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(RANDOM_VALUE);
        (gameplayService as any).findTurnOrder(roomInfoMock3);

        expect(roomInfoMock3.turnOrder[0]).toBe('player1');
        expect(roomInfoMock3.turnOrder).toEqual(['player1', 'player2', 'player3']);
        randomSpy.mockRestore();
    });

    it('should assign shuffled starting positions to players', () => {
        const FOUR = 4;
        const THREE = 3;
        const playerPositions = {
            player1: { current: { x: 3, y: 3 }, init: { x: 3, y: 3 } },
            player2: { current: { x: 2, y: 2 }, init: { x: 2, y: 2 } },
            player3: { current: { x: 1, y: 1 }, init: { x: 1, y: 1 } },
        };
        const roomInfoMock4: RoomInfo = {
            ...roomInfoMock2,
            currentTurn: 0,
            turnOrder: ['player1', 'player2', 'player3'],
            getPlayer: jest.fn((id) => ({
                player1: player,
                player2,
                player3,
            }[id])),
            playerCount: 3,
            players: {
                player1: { player },
                player2: { player: player2 },
                player3: { player: player3 },
            },
            isFull: jest.fn().mockReturnValue(false),
            hasMinPlayers: jest.fn().mockReturnValue(true),
            setPlayer: jest.fn(),
            removePlayer: jest.fn(),
            getPlayerList: jest.fn().mockReturnValue([]),
            getBoardTile: jest.fn().mockReturnValue({ item: ItemType.START, playerId: null }),
            getPlayerCoords: jest.fn((id) => (
                playerPositions[id]
            )),
            getPlayerAttributes: jest.fn(),
            getPlayerData: jest.fn((id) => ({
                player: id === 'player1' ? player : id === 'player2' ? player2 : player3,
                coords: playerPositions[id],
            })),
        } as unknown as RoomInfo;

        const shuffledMock = jest.spyOn((gameplayService as any), 'shuffleArray').mockImplementation((arr) => arr);
        const findStartingPosMock = jest.spyOn(gameplayService, 'findStartingPos' as any).mockReturnValue([
            { x: 1, y: 1 },
            { x: 2, y: 2 },
            { x: 3, y: 3 },
            { x: 4, y: 4 },
        ]);
        const result = (gameplayService as any).selectStartingPos(roomInfoMock4);

        expect(result).toHaveLength(THREE);
        expect(result).toEqual([
            [1, { x: 3, y: 3 }],
            [2, { x: 2, y: 2 }],
            [THREE, { x: 1, y: 1 }],
        ]);

        expect(roomInfoMock4.getBoardTile).toHaveBeenCalledTimes(FOUR);
        expect(roomInfoMock4.getBoardTile).toHaveBeenCalledWith({ x: 3, y: 3 });
        expect(roomInfoMock4.getBoardTile).toHaveBeenCalledWith({ x: 2, y: 2 });
        expect(roomInfoMock4.getBoardTile).toHaveBeenCalledWith({ x: 1, y: 1 });

        expect(roomInfoMock4.getPlayerData('player1').coords).toEqual({ current: { x: 3, y: 3 }, init: { x: 3, y: 3 } });
        expect(roomInfoMock4.getPlayerData('player2').coords).toEqual({ current: { x: 2, y: 2 }, init: { x: 2, y: 2 } });
        expect(roomInfoMock4.getPlayerData('player3').coords).toEqual({ current: { x: 1, y: 1 }, init: { x: 1, y: 1 } });

        shuffledMock.mockRestore();
        findStartingPosMock.mockRestore();
    });

    it('should return the coordinates of all START tiles on the board', () => {
        const boardMock: GameBoardTile[][] = [
            [
                { type: TileType.BASE, item: ItemType.NONE },
                { type: TileType.BASE, item: ItemType.START },
                { type: TileType.BASE, item: ItemType.NONE }
            ],
            [
                { type: TileType.BASE, item: ItemType.NONE },
                { type: TileType.BASE, item: ItemType.NONE },
                { type: TileType.BASE, item: ItemType.START }
            ],
            [
                { type: TileType.BASE, item: ItemType.START },
                { type: TileType.BASE, item: ItemType.NONE },
                { type: TileType.BASE, item: ItemType.NONE }
            ],
        ];
        const result = (gameplayService as any).findStartingPos(boardMock);
        expect(result).toEqual([
            { x: 1, y: 0 },
            { x: 2, y: 1 },
            { x: 0, y: 2 },
        ]);
    });

    it('should invalidate the player turn by setting action and movement to 0', () => {
        const testPlayer: Player = {
            id: 'test-id',
            roomId: 'room1',
            name: 'TestPlayer',
            attributes: {
                action: 5,
                movement: 10,
                attack: 10,
                defense: 5,
                speed: 7,
                health: 50,
                maxHealth: 50,
                evade: 3,
                d4: DiceOption.ATTACK,
                d6: DiceOption.DEFENSE,
            },
        } as unknown as Player;

        (gameplayService as any)['invalidatePlayerTurn'](testPlayer);

        expect(testPlayer.attributes.action).toBe(0);
        expect(testPlayer.attributes.movement).toBe(0);
    });

    describe('doAction', () => {
        it('should call movementService.doAction with correct parameters and return its result', () => {
            const roomId = 'room1';
            const playerId = 'player1';
            const coords = { x: 3, y: 2 };
            const expectedResult = true;
            movementService.doAction.mockReturnValue(expectedResult);
            const result = gameplayService.doAction(roomId, playerId, coords);
            expect(movementService.doAction).toHaveBeenCalledWith(roomId, playerId, coords);
            expect(result).toBe(expectedResult);
        });

        it('should return false if movementService.doAction returns false', () => {
            movementService.doAction.mockReturnValue(false);
            const result = gameplayService.doAction('room1', 'player1', { x: 1, y: 1 });
            expect(result).toBe(false);
        });
    });

    describe('startGame', () => {
        it('should correctly initialize a game in CTF mode', () => {
            const roomInfoMock = {
                ...roomInfoMock2,
                gameMode: GameMode.CTF,
                isDebug: false,
                board: [[{ type: TileType.BASE, item: ItemType.RANDOM }, { type: TileType.BASE, item: ItemType.NONE }]],
                turnOrder: ['player1', 'player2'],
                getPlayer: jest.fn().mockReturnValue({ name: 'Player1' }),
                getBoardTile: jest.fn(),
            } as unknown as RoomInfo;

            jest.spyOn(roomService, 'getRoomInfo').mockReturnValue(roomInfoMock);
            jest.spyOn(gameplayService as any, 'assignTeams').mockImplementation();
            jest.spyOn(gameplayService as any, 'selectStartingPos').mockImplementation();
            jest.spyOn(gameplayService as any, 'replaceRandomItems').mockImplementation();

            gameplayService.startGame(roomInfoMock.id, false);

            expect(roomInfoMock.isDebug).toBe(false);
            expect(gameplayService['assignTeams']).toHaveBeenCalledWith(roomInfoMock);
        });
    });

    describe('checkCTFWinCondition', () => {
        it('should set winner when a player with flag returns to base', () => {
            const roomInfo = {
                gameMode: GameMode.CTF,
                getPlayerData: jest.fn().mockReturnValue({
                    player: { id: 'player1', hasFlag: true },
                    coords: {
                        current: { x: 0, y: 0 },
                        init: { x: 0, y: 0 }
                    }
                })
            } as unknown as RoomInfo;

            gameplayService.checkCTFWinCondition(roomInfo, 'player1');
            expect(roomInfo.winner).toBe('player1');
        });

        it('should not set winner if conditions are not met', () => {
            const roomInfo = {
                gameMode: GameMode.CTF,
                getPlayerData: jest.fn().mockReturnValue({
                    player: { id: 'player1', hasFlag: true },
                    coords: {
                        current: { x: 1, y: 1 },
                        init: { x: 0, y: 0 }
                    }
                })
            } as unknown as RoomInfo;

            gameplayService.checkCTFWinCondition(roomInfo, 'player1');
            expect(roomInfo.winner).toBeUndefined();
        });
    });

    describe('assignTeams', () => {
        it('should correctly assign teams in CTF mode', () => {
            const FOUR = 4;
            const players = [
                { id: 'player1', team: undefined },
                { id: 'player2', team: undefined },
                { id: 'player3', team: undefined },
                { id: 'player4', team: undefined }
            ];

            const roomInfo = {
                gameMode: GameMode.CTF,
                turnOrder: ['player1', 'player2', 'player3', 'player4'],
                getPlayer: jest.fn((id) => players.find((p) => p.id === id)),
            } as unknown as RoomInfo;

            jest.spyOn((gameplayService as any), 'shuffleArray').mockImplementation((arr) => arr);

            gameplayService['assignTeams'](roomInfo);

            expect(roomInfo.getPlayer).toHaveBeenCalledTimes(FOUR);

            const wizardCount = players.filter((p) => p.team === 'WIZARDS').length;
            const warriorCount = players.filter((p) => p.team === 'WARRIORS').length;

            expect(wizardCount).toBe(2);
            expect(warriorCount).toBe(2);
        });
    });

    describe('replaceRandomItems', () => {
        it('should replace random items on the board', () => {
            const board: GameBoardTile[][] = [
                [{ type: TileType.BASE, item: ItemType.RANDOM }, { type: TileType.BASE, item: ItemType.NONE }],
                [{ type: TileType.BASE, item: ItemType.RANDOM }, { type: TileType.BASE, item: ItemType.CONDITION1 }]
            ];

            gameplayService['replaceRandomItems'](board);

            board.forEach((row) => {
                row.forEach((tile) => {
                    expect(tile.item).not.toBe(ItemType.RANDOM);
                });
            });
        });
    });

    describe('findStartingPos', () => {
        it('should find all valid starting positions', () => {
            const board: GameBoardTile[][] = [
                [{ type: TileType.BASE, item: ItemType.START }, { type: TileType.BASE, item: ItemType.NONE }],
                [{ type: TileType.BASE, item: ItemType.START }, { type: TileType.WALL, item: ItemType.NONE }]
            ];

            const startingPositions = gameplayService['findStartingPos'](board);

            expect(startingPositions).toHaveLength(2);
            expect(startingPositions).toContainEqual({ x: 0, y: 0 });
            expect(startingPositions).toContainEqual({ x: 0, y: 1 });
        });
    });

    describe('selectStartingPos', () => {
        it('should correctly assign starting positions to players', () => {
            const roomInfo = {
                maxPlayers: 4,
                turnOrder: ['player1', 'player2'],
                board: [
                    [{ type: TileType.BASE, item: ItemType.START }, { type: TileType.BASE, item: ItemType.START }],
                    [{ type: TileType.BASE, item: ItemType.START }, { type: TileType.BASE, item: ItemType.START }]
                ],
                getBoardTile: jest.fn().mockReturnValue({}),
                getPlayerData: jest.fn().mockReturnValue({ coords: {} }),
                getPlayer: jest.fn().mockReturnValue({ avatar: 1 }),
                getPlayerCoords: jest.fn().mockReturnValue({ init: { x: 0, y: 0 } }),
            } as unknown as RoomInfo;

            jest.spyOn((gameplayService as any), 'shuffleArray').mockImplementation((arr) => arr);

            const result = gameplayService['selectStartingPos'](roomInfo);

            expect(result).toHaveLength(2);
            expect(roomInfo.getPlayerData).toHaveBeenCalledTimes(2);
            expect(roomInfo.getBoardTile).toHaveBeenCalled();
        });
    });

    describe('shuffleArray', () => {
        const ARRAY_ELEMENT = 42;
        const SHUFFLE_TIME = 10;
        const ORIGINAL_ARRAY = [1, 2, 0, 2, 0];
        const DIFFERENT_ARRAY = 5;

        it('should return an array with the same elements in a different order', () => {
          const shuffledArray = gameplayService['shuffleArray']([...ORIGINAL_ARRAY]);
    
          expect(shuffledArray).toHaveLength(ORIGINAL_ARRAY.length);
          expect(shuffledArray.sort()).toEqual(ORIGINAL_ARRAY.sort());
    
          let differentOrderCount = 0;
          for (let i = 0; i < SHUFFLE_TIME; i++) {
            if (gameplayService['shuffleArray']([...ORIGINAL_ARRAY]).join('') !== ORIGINAL_ARRAY.join('')) {
              differentOrderCount++;
            }
          }
          expect(differentOrderCount).toBeGreaterThan(DIFFERENT_ARRAY);
        });
    
        it('should return an empty array when given an empty array', () => {
          expect(gameplayService['shuffleArray']([])).toEqual([]);
        });
    
        it('should return the same array when it has one element', () => {
          expect(gameplayService['shuffleArray']([ARRAY_ELEMENT])).toEqual([ARRAY_ELEMENT]);
        });
      });
});
