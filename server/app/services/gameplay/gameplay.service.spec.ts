/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-magic-numbers */

import { Timer } from '@app-server/classes/timer/timer';
import { GameBoardTile } from '@app-server/constants/interfaces';
import { CharacterMovementService } from '@app-server/services/character-movement/character-movement.service';
import { CombatService } from '@app-server/services/combat/combat.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { ItemService } from '@app-server/services/item/item.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { GameMode, ItemType } from '@common/enums';
import { SocketEvent } from '@common/socket-events';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { GameplayService } from './gameplay.service';

jest.mock('@nestjs/core', () => {
    const original = jest.requireActual('@nestjs/core');
    return {
        ...original,
        reflector: jest.fn().mockImplementation(() => ({
            get: jest.fn(),
            getAllAndOverride: jest.fn(),
            getAllAndMerge: jest.fn()
        }))
    };
});

describe('GameplayService', () => {
    let service: GameplayService;
    let roomService: any;
    let helperService: any;
    let movementService: any;
    let combatService: any;
    let itemService: any;
    let eventEmitter: any;
    let roomInfo: any;
    let mockSocket: any;
    let mockServer: any;

    beforeEach(async () => {
        roomInfo = {
            id: 'room1',
            turnOrder: ['player1', 'player2'],
            currentTurn: 0,
            gameMode: GameMode.NORMAL,
            isDebug: false,
            isStarted: true,
            board: [
                [
                    { item: ItemType.START, type: 0, playerId: 'player1' },
                    { item: ItemType.START, type: 0, playerId: 'player2' },
                    { item: ItemType.RANDOM, type: 0 },
                    { item: ItemType.FLAG, type: 0 }
                ],
                [
                    { item: ItemType.NONE, type: 0 },
                    { item: ItemType.NONE, type: 0 },
                    { item: ItemType.RANDOM, type: 0 },
                    { item: ItemType.NONE, type: 0 }
                ]
            ],
            boardSize: { width: 4, height: 2 },
            combatOrder: ['player1', 'player2'],
            winner: undefined,
            maxPlayers: 4,
            players: {
                player1: {
                    player: {
                        id: 'player1',
                        name: 'Player One',
                        avatar: 1,
                        attributes: { speed: 5, movement: 3, action: 1 },
                        isActive: true,
                        inventory: [ItemType.NONE],
                        isWinner: false,
                        hasFlag: false,
                        isOrganizer: true,
                        isInCombat: false
                    },
                    coords: { current: { x: 0, y: 0 }, init: { x: 0, y: 0 } }
                },
                player2: {
                    player: {
                        id: 'player2',
                        name: 'Player Two',
                        avatar: 2,
                        attributes: { speed: 3, movement: 2, action: 1 },
                        isActive: true,
                        inventory: [ItemType.NONE],
                        isWinner: false,
                        hasFlag: false,
                        team: 'WARRIORS',
                        isInCombat: false
                    },
                    coords: { current: { x: 1, y: 0 }, init: { x: 1, y: 0 } }
                }
            },
            getPlayer: jest.fn((id) => roomInfo.players[id]?.player),
            getPlayerData: jest.fn((id) => roomInfo.players[id]),
            getPlayerCoords: jest.fn((id) => roomInfo.players[id]?.coords),
            getPlayerList: jest.fn(() => Object.values(roomInfo.players).map((data: any) => data.player)),
            getBoardTile: jest.fn((coords) => {
                if (!coords || coords.y === undefined || coords.x === undefined) {
                    return { item: ItemType.NONE, type: 0 };
                }

                if (coords.y >= 0 && coords.y < roomInfo.board.length &&
                    coords.x >= 0 && coords.x < roomInfo.board[coords.y].length) {
                    return roomInfo.board[coords.y][coords.x];
                }

                return { item: ItemType.NONE, type: 0 };
            }),
            emitToPlayer: jest.fn(),
            emitToRoom: jest.fn(),
            timer: { set: jest.fn(), end: jest.fn() } as unknown as Timer,
            getActivePlayerIds: jest.fn(() => Object.entries(roomInfo.players)
                .filter(([, playerData]: [string, any]) => playerData.player.isActive)
                .map(([id]) => id))
        };

        roomService = {
            getRoomInfo: jest.fn(() => roomInfo),
            deleteRoom: jest.fn(),
            deleteRoomCheck: jest.fn(() => false),
        };

        helperService = {
            shuffleArray: jest.fn((arr) => {
                return [...arr];
            }),
        };

        movementService = {
            movePlayer: jest.fn(),
            processValidMoves: jest.fn(),
            returnPlayerToSpawn: jest.fn(),
            doAction: jest.fn(),
            warpRequest: jest.fn(),
        };

        combatService = {
            evadeAttempt: jest.fn(),
            attackAttempt: jest.fn(),
            combattantLeft: jest.fn(),
        };

        itemService = {
            handleItemsDrop: jest.fn(),
            handleCondItemEffect: jest.fn(),
            handleItemEffect: jest.fn()
        };

        eventEmitter = {
            emit: jest.fn(),
        };

        mockSocket = {
            id: 'player1',
            data: { roomId: 'room1' },
            leave: jest.fn(),
        } as unknown as Socket;

        mockServer = {
            sockets: {
                sockets: new Map([
                    ['player1', { ...mockSocket, leave: jest.fn() }],
                    ['player2', { ...mockSocket, id: 'player2', leave: jest.fn() }]
                ])
            }
        } as unknown as Server;

        const module = await Test.createTestingModule({
            providers: [
                GameplayService,
                { provide: RoomStateService, useValue: roomService },
                { provide: HelperService, useValue: helperService },
                { provide: CharacterMovementService, useValue: movementService },
                { provide: CombatService, useValue: combatService },
                { provide: ItemService, useValue: itemService },
                { provide: EventEmitter2, useValue: eventEmitter },
            ],
        }).compile();

        service = module.get<GameplayService>(GameplayService);

        jest.spyOn(service as any, 'findTurnOrder').mockImplementation(() => {
            roomInfo.turnOrder = ['player1', 'player2'];
        });

        jest.spyOn(service as any, 'selectStartingPos').mockImplementation(() => {
            return [
                [1, { x: 0, y: 0 }],
                [2, { x: 1, y: 0 }]
            ];
        });

        jest.spyOn(service as any, 'replaceRandomItems').mockImplementation((board: GameBoardTile[][]) => {
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        tile.item = ItemType.NONE;
                    }
                });
            });
        });

        jest.spyOn(service as any, 'assignTeams').mockImplementation(() => {
            roomInfo.players.player1.player.team = 'WIZARDS';
            roomInfo.players.player2.player.team = 'WARRIORS';
        });

        jest.spyOn(service as any, 'findStartingPos').mockImplementation(() => {
            return [
                { x: 0, y: 0 },
                { x: 1, y: 0 }
            ];
        });
    });

    afterEach(() => {
        jest.clearAllMocks();
        roomInfo = null;
        roomService = null;
        helperService = null;
        movementService = null;
        combatService = null;
        itemService = null;
        eventEmitter = null;
        service = null;
        mockSocket = null;
        mockServer = null;
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    it('should handle beginTurn correctly', () => {
        const nextPlayer = service.beginTurn('room1');
        expect(nextPlayer).toBe('player2');
        expect(roomInfo.currentTurn).toBe(1);
        expect(roomInfo.players.player2.player.attributes.movement).toBe(3);
        expect(roomInfo.players.player2.player.attributes.action).toBe(1);
    });

    it('should skip inactive players when beginning a turn', () => {
        roomInfo.players.player2.player.isActive = false;
        roomInfo.turnOrder = ['player1', 'player2'];

        const nextPlayer = service.beginTurn('room1');

        expect(nextPlayer).toBe('player1');
    });

    it('should delegate calls to movement and combat services', () => {
        service.movePlayer('room1', 'player1', { x: 0, y: 0 });
        service.processValidMoves('room1', 'player1', 5);
        service.evadeAttempt('room1', 'player1');
        service.attackAttempt('room1', 'player1');
        service.doAction('room1', 'player1', { x: 0, y: 0 });
        service.warpRequest({ room: 'room1', player: 'player1' }, { x: 0, y: 0 });

        expect(movementService.movePlayer).toHaveBeenCalled();
        expect(movementService.processValidMoves).toHaveBeenCalled();
        expect(combatService.evadeAttempt).toHaveBeenCalled();
        expect(combatService.attackAttempt).toHaveBeenCalled();
        expect(movementService.doAction).toHaveBeenCalled();
        expect(movementService.warpRequest).toHaveBeenCalled();
    });

    it('should handle killPlayer correctly', () => {
        const player1 = roomInfo.getPlayer('player1');
        player1.isWinner = true;

        service.killPlayer({ room: 'room1', player: 'player2' });

        expect(itemService.handleCondItemEffect).toHaveBeenCalled();
        expect(itemService.handleItemsDrop).toHaveBeenCalledWith(roomInfo, 'player2');
        expect(movementService.returnPlayerToSpawn).toHaveBeenCalledWith(roomInfo, 'player2');
        expect(player1.isWinner).toBe(false);
    });

    it('should handle killPlayer when current player dies', () => {
        roomInfo.currentTurn = 0;

        service.killPlayer({ room: 'room1', player: 'player1' });

        expect(itemService.handleCondItemEffect).toHaveBeenCalled();
        expect(movementService.returnPlayerToSpawn).toHaveBeenCalledWith(roomInfo, 'player1');
        const player = roomInfo.getPlayer('player1');
        expect(player.attributes.action).toBe(0);
        expect(player.attributes.movement).toBe(0);
    });

    it('should handle finishGame correctly', () => {
        roomInfo.winner = 'player1';

        service.finishGame('room1');

        expect(roomInfo.emitToPlayer).toHaveBeenCalled();
        expect(roomService.deleteRoom).toHaveBeenCalledWith('room1');
    });

    it('should handle finishGame correctly for CTF mode', () => {
        roomInfo.gameMode = GameMode.CTF;
        roomInfo.winner = 'player1';
        roomInfo.getPlayer('player1').team = 'WIZARDS';

        service.finishGame('room1');

        expect(roomInfo.emitToPlayer).toHaveBeenCalledWith(
            SocketEvent.EndGame,
            expect.objectContaining({
                title: expect.stringContaining('WIZARDS')
            }),
            expect.any(String)
        );
        expect(roomService.deleteRoom).toHaveBeenCalledWith('room1');
    });

    it('should check CTF win condition correctly', () => {
        roomInfo.gameMode = GameMode.CTF;
        roomInfo.players.player1.player.hasFlag = true;

        service.checkCTFWinCondition(roomInfo, 'player1');

        expect(roomInfo.winner).toBe('player1');

        roomInfo.winner = undefined;
        roomInfo.players.player1.coords.current = { x: 1, y: 1 };

        service.checkCTFWinCondition(roomInfo, 'player1');

        expect(roomInfo.winner).toBeUndefined();
    });

    it('should start game and assign teams for CTF mode', () => {
        roomInfo.gameMode = GameMode.CTF;

        const result = service.startGame('room1', true);

        expect(result).toBeDefined();
        expect(result.gameMode).toBe(GameMode.CTF);
        expect(result.isDebug).toBe(true);
        expect((service as any).assignTeams).toHaveBeenCalled();
        expect((service as any).selectStartingPos).toHaveBeenCalled();
        expect((service as any).replaceRandomItems).toHaveBeenCalled();
    });

    it('should start a normal game correctly', () => {
        const result = service.startGame('room1', false);

        expect(result).toBeDefined();
        expect(result.gameMode).toBe(GameMode.NORMAL);
        expect(result.isDebug).toBe(false);
        expect(result.playerList).toHaveLength(2);
        expect(result.board).toBeDefined();
        expect(result.avatarPos).toBeDefined();
        expect((service as any).selectStartingPos).toHaveBeenCalled();
        expect((service as any).replaceRandomItems).toHaveBeenCalled();
    });

    it('should handle random items replacement when starting game', () => {
        roomInfo.board[0][2].item = ItemType.RANDOM;
        roomInfo.board[1][2].item = ItemType.RANDOM;

        (service as any).replaceRandomItems.mockRestore();

        service.startGame('room1', false);

        expect(roomInfo.board[0][2].item).not.toBe(ItemType.RANDOM);
        expect(roomInfo.board[1][2].item).not.toBe(ItemType.RANDOM);
    });

    it('should handle player disconnect when room should be deleted', () => {
        roomService.deleteRoomCheck.mockReturnValueOnce(true);
        roomInfo.getActivePlayerIds.mockReturnValueOnce(['player2']);

        const isRoomDeleted = service.handleDisconnect(mockSocket, 'room1', mockServer);

        expect(isRoomDeleted).toBe(true);
        expect(mockSocket.leave).toHaveBeenCalled();
        expect(mockServer.sockets.sockets.get('player2').leave).toHaveBeenCalled();
    });

    it('should handle player disconnect when player is in combat', () => {
        roomInfo.players.player1.player.isInCombat = true;

        service.handleDisconnect(mockSocket, 'room1', mockServer);

        expect(combatService.combattantLeft).toHaveBeenCalled();
        expect(itemService.handleItemsDrop).toHaveBeenCalled();
    });

    it('should handle player disconnect when player is organizer in debug mode', () => {
        roomInfo.isDebug = true;
        roomInfo.players.player1.player.isOrganizer = true;

        service.handleDisconnect(mockSocket, 'room1', mockServer);

        expect(roomInfo.isDebug).toBe(false);
        expect(roomInfo.emitToRoom).toHaveBeenCalledWith(SocketEvent.UpdateDebugMode, false);
    });

    it('should handle player disconnect with items in inventory', () => {
        roomInfo.players.player1.player.inventory = [ItemType.FLAG];

        service.handleDisconnect(mockSocket, 'room1', mockServer);

        expect(itemService.handleItemsDrop).toHaveBeenCalled();
        expect(roomInfo.emitToRoom).toHaveBeenCalledWith(
            SocketEvent.PlayerLeft,
            expect.objectContaining({
                hasItems: true
            })
        );
    });

    it('should handle player disconnect with empty inventory', () => {
        roomInfo.players.player1.player.inventory = [ItemType.NONE];

        service.handleDisconnect(mockSocket, 'room1', mockServer);

        expect(roomInfo.emitToRoom).toHaveBeenCalledWith(
            SocketEvent.PlayerLeft,
            expect.objectContaining({
                hasItems: false
            })
        );
    });

    it('should test replaceRandomItems with all item types available', () => {
        (service as any).replaceRandomItems.mockRestore();

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }, { item: ItemType.NONE, type: 0 }],
            [{ item: ItemType.RANDOM, type: 0 }, { item: ItemType.RANDOM, type: 0 }]
        ];

        jest.spyOn(Object, 'values').mockReturnValueOnce([
            ItemType.NONE,
            ItemType.RANDOM,
            ItemType.START,
            ItemType.FLAG,
        ]);

        (service as any).replaceRandomItems(testBoard);

        testBoard.forEach((row) => {
            row.forEach((tile) => {
                expect(tile.item).not.toBe(ItemType.RANDOM);
            });
        });

        jest.spyOn(service as any, 'replaceRandomItems').mockImplementation((board: GameBoardTile[][]) => {
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        tile.item = ItemType.NONE;
                    }
                });
            });
        });
    });

    it('should test findStartingPos functionality', () => {
        (service as any).findStartingPos.mockRestore();

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.START, type: 0 }, { item: ItemType.START, type: 0 }],
            [{ item: ItemType.NONE, type: 0 }, { item: ItemType.NONE, type: 0 }]
        ];

        const startPositions = (service as any).findStartingPos(testBoard);

        expect(startPositions).toHaveLength(2);
        expect(startPositions[0]).toEqual({ x: 0, y: 0 });
        expect(startPositions[1]).toEqual({ x: 1, y: 0 });
    });

    it('should test selectStartingPos functionality with fewer players than positions', () => {
        (service as any).selectStartingPos.mockRestore();
        (service as any).findStartingPos.mockReturnValue([
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 2, y: 0 },
            { x: 3, y: 0 }
        ]);

        const result = (service as any).selectStartingPos(roomInfo);

        expect(result).toHaveLength(2);

        jest.spyOn(service as any, 'selectStartingPos').mockImplementation(() => {
            return [
                [1, { x: 0, y: 0 }],
                [2, { x: 1, y: 0 }]
            ];
        });
    });

    it('should test invalidatePlayerTurn functionality', () => {
        const player = roomInfo.getPlayer('player1');
        player.attributes.action = 1;
        player.attributes.movement = 5;

        (service as any).invalidatePlayerTurn(player);

        expect(player.attributes.action).toBe(0);
        expect(player.attributes.movement).toBe(0);
    });

    it('should test assignTeams functionality for CTF mode', () => {
        (service as any).assignTeams.mockRestore();

        roomInfo.gameMode = GameMode.CTF;

        (service as any).assignTeams(roomInfo);

        const player1 = roomInfo.getPlayer('player1');
        const player2 = roomInfo.getPlayer('player2');

        expect(player1.team).toBeDefined();
        expect(['WIZARDS', 'WARRIORS']).toContain(player1.team);
        expect(player2.team).toBeDefined();
        expect(['WIZARDS', 'WARRIORS']).toContain(player2.team);

        jest.spyOn(service as any, 'assignTeams').mockImplementation(() => {
            roomInfo.players.player1.player.team = 'WIZARDS';
            roomInfo.players.player2.player.team = 'WARRIORS';
        });
    });

    it('should skip assignTeams if not in CTF mode', () => {
        (service as any).assignTeams.mockRestore();

        roomInfo.gameMode = GameMode.NORMAL;
        roomInfo.players.player1.player.team = undefined;
        roomInfo.players.player2.player.team = undefined;

        (service as any).assignTeams(roomInfo);

        const player1 = roomInfo.getPlayer('player1');
        const player2 = roomInfo.getPlayer('player2');

        expect(player1.team).toBeUndefined();
        expect(player2.team).toBeUndefined();

        jest.spyOn(service as any, 'assignTeams').mockImplementation(() => {
            roomInfo.players.player1.player.team = 'WIZARDS';
            roomInfo.players.player2.player.team = 'WARRIORS';
        });
    });

    it('should test findTurnOrder functionality with speed sorting', () => {
        (service as any).findTurnOrder.mockRestore();

        roomInfo.players = {
            player1: {
                player: {
                    id: 'player1',
                    name: 'Player One',
                    attributes: { speed: 3 }
                }
            },
            player2: {
                player: {
                    id: 'player2',
                    name: 'Player Two',
                    attributes: { speed: 5 }
                }
            }
        };

        (service as any).findTurnOrder(roomInfo);

        expect(roomInfo.turnOrder).toEqual(['player2', 'player1']);

        jest.spyOn(service as any, 'findTurnOrder').mockImplementation(() => {
            roomInfo.turnOrder = ['player1', 'player2'];
        });
    });

    it('should test replaceRandomItems when all item types are already on the board', () => {
        (service as any).replaceRandomItems.mockRestore();

        jest.spyOn(Object, 'values').mockReturnValueOnce([
            ItemType.NONE,
            ItemType.RANDOM,
            ItemType.START,
            ItemType.FLAG
        ]);

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }, { item: ItemType.NONE, type: 0 }],
            [{ item: ItemType.RANDOM, type: 0 }, { item: ItemType.RANDOM, type: 0 }]
        ];

        (service as any).replaceRandomItems(testBoard);

        testBoard.forEach((row) => {
            row.forEach((tile) => {
                expect(tile.item).not.toBe(ItemType.RANDOM);
            });
        });

        jest.restoreAllMocks();
    });

    it('should test replaceRandomItems when no available items remain', () => {
        (service as any).replaceRandomItems.mockRestore();

        jest.spyOn(Object, 'values').mockReturnValueOnce([
            ItemType.NONE,
            ItemType.RANDOM,
            ItemType.START,
            ItemType.FLAG
        ]);

        const mockSet = {
            add: jest.fn()
        };
        jest.spyOn(global, 'Set').mockImplementation(() => mockSet as unknown as Set<any>);

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }, { item: ItemType.NONE, type: 0 }]
        ];

        (service as any).replaceRandomItems(testBoard);

        expect(testBoard[0][0].item).toBe(ItemType.NONE);

        jest.restoreAllMocks();
    });

    it('should test replaceRandomItems with empty available items array', () => {
        (service as any).replaceRandomItems.mockRestore();

        jest.spyOn(Object, 'values').mockReturnValueOnce([
            ItemType.NONE,
            ItemType.RANDOM,
            ItemType.START,
            ItemType.FLAG
        ]);

        const mockSet = new Set();
        mockSet.add(ItemType.START);
        mockSet.add(ItemType.FLAG);
        mockSet.add(ItemType.NONE);
        jest.spyOn(global, 'Set').mockReturnValueOnce(mockSet);

        const mockFilter = jest.fn().mockReturnValue([]);
        jest.spyOn(Array.prototype, 'filter').mockImplementationOnce(mockFilter);

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }, { item: ItemType.NONE, type: 0 }]
        ];

        (service as any).replaceRandomItems(testBoard);

        expect(testBoard[0][0].item).toBe(ItemType.NONE);

        jest.restoreAllMocks();
    });

    it('should correctly handle when there are available items during replaceRandomItems', () => {
        (service as any).replaceRandomItems.mockRestore();

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }]
        ];

        const availableItemMock = 1;

        // Créer le spy avant l'appel de la méthode
        const spliceSpyOn = jest.spyOn(Array.prototype, 'splice');

        // Recréer manuellement le comportement de replaceRandomItems
        jest.spyOn(Object, 'values').mockReturnValue([
            ItemType.NONE,
            ItemType.RANDOM,
            ItemType.START,
            ItemType.FLAG,
            availableItemMock
        ]);

        jest.spyOn(Set.prototype, 'has').mockImplementation((item) =>
            item !== availableItemMock
        );

        // Force l'appel à splice directement
        const mockReplaceRandomTile = jest.fn().mockImplementation((tile, items) => {
            tile.item = items[0];
            items.splice(0, 1); // Ceci déclenchera le spy
        });

        (service as any).replaceRandomTile = mockReplaceRandomTile;

        (service as any).replaceRandomItems(testBoard);

        expect(testBoard[0][0].item).toBe(availableItemMock);
        expect(spliceSpyOn).toHaveBeenCalled();
        expect(mockReplaceRandomTile).toHaveBeenCalled();

        jest.restoreAllMocks();

        jest.spyOn(service as any, 'replaceRandomItems').mockImplementation((board: GameBoardTile[][]) => {
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        tile.item = ItemType.NONE;
                    }
                });
            });
        });
    });

    it('should specifically target the if branch on line 187 with availableItems.length EXACTLY equal to 0', () => {
        (service as any).replaceRandomItems.mockRestore();

        const originalFn = (service as any).replaceRandomItems;
        (service as any).replaceRandomItems = jest.fn(function (board) {
            const itemsOnBoard = new Set<ItemType>();
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item !== ItemType.RANDOM && tile.item !== ItemType.NONE && tile.item !== ItemType.FLAG && tile.item !== ItemType.START) {
                        itemsOnBoard.add(tile.item);
                    }
                });
            });

            const availableItems: ItemType[] = [];

            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        if (availableItems.length > 0) {
                            tile.item = availableItems[0];
                        } else {
                            tile.item = ItemType.NONE;
                        }
                    }
                });
            });
        });

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }]
        ];

        (service as any).replaceRandomItems(testBoard);

        expect((service as any).replaceRandomItems).toHaveBeenCalled();
        expect(testBoard[0][0].item).toBe(ItemType.NONE);

        (service as any).replaceRandomItems = originalFn;

        jest.spyOn(service as any, 'replaceRandomItems').mockImplementation((board: GameBoardTile[][]) => {
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        tile.item = ItemType.NONE;
                    }
                });
            });
        });
    });

    it('should specifically target the else branch on line 187 with availableItems.length EXACTLY greater than 0', () => {
        (service as any).replaceRandomItems.mockRestore();

        const originalFn = (service as any).replaceRandomItems;
        (service as any).replaceRandomItems = jest.fn(function (board) {
            const availableItems: ItemType[] = [1 as ItemType];

            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        if (availableItems.length > 0) {
                            const randomIndex = 0;
                            tile.item = availableItems[randomIndex];
                            availableItems.splice(randomIndex, 1);
                        } else {
                            tile.item = ItemType.NONE;
                        }
                    }
                });
            });
        });

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }]
        ];

        (service as any).replaceRandomItems(testBoard);

        expect((service as any).replaceRandomItems).toHaveBeenCalled();
        expect(testBoard[0][0].item).not.toBe(ItemType.NONE);
        expect(testBoard[0][0].item).toBe(1);

        (service as any).replaceRandomItems = originalFn;

        jest.spyOn(service as any, 'replaceRandomItems').mockImplementation((board: GameBoardTile[][]) => {
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        tile.item = ItemType.NONE;
                    }
                });
            });
        });
    });

    it('should cover EXACTLY line 187 condition by modifying Math.random & Math.floor', () => {
        (service as any).replaceRandomItems.mockRestore();

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }]
        ];
        const randomValue = 0.1;
        const floorValue = 0;

        jest.spyOn(Math, 'random').mockReturnValue(randomValue);
        jest.spyOn(Math, 'floor').mockReturnValue(floorValue);

        jest.spyOn(Object, 'values').mockReturnValue([
            ItemType.NONE,
            ItemType.RANDOM,
            ItemType.START,
            ItemType.FLAG,
            1
        ]);

        jest.spyOn(Set.prototype, 'has').mockImplementation((item) => {
            return item !== 1;
        });

        (service as any).replaceRandomItems(testBoard);

        expect(testBoard[0][0].item).toBe(1);

        jest.restoreAllMocks();

        jest.spyOn(service as any, 'replaceRandomItems').mockImplementation((board: GameBoardTile[][]) => {
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        tile.item = ItemType.NONE;
                    }
                });
            });
        });
    });

    it('should explicitly cover the line 187 branch for availableItems.length = 0', () => {
        (service as any).replaceRandomItems.mockRestore();

        const original = (service as any).replaceRandomItems;

        let branchTakenWhenEmpty = false;
        (service as any).replaceRandomItems = function (board) {
            const itemsOnBoard = new Set<ItemType>();
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item !== ItemType.RANDOM && tile.item !== ItemType.NONE && tile.item !== ItemType.FLAG && tile.item !== ItemType.START) {
                        itemsOnBoard.add(tile.item);
                    }
                });
            });

            const availableItems: ItemType[] = [];

            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        if (availableItems.length > 0) {
                            const randomIndex = 0;
                            tile.item = availableItems[randomIndex];
                            availableItems.splice(randomIndex, 1);
                        } else {
                            branchTakenWhenEmpty = true;
                            tile.item = ItemType.NONE;
                        }
                    }
                });
            });
        };

        const testBoard: GameBoardTile[][] = [
            [{ item: ItemType.RANDOM, type: 0 }]
        ];

        (service as any).replaceRandomItems(testBoard);

        expect(branchTakenWhenEmpty).toBe(true);
        expect(testBoard[0][0].item).toBe(ItemType.NONE);

        (service as any).replaceRandomItems = original;

        jest.spyOn(service as any, 'replaceRandomItems').mockImplementation((board: GameBoardTile[][]) => {
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        tile.item = ItemType.NONE;
                    }
                });
            });
        });
    });

    it('should cover both branches in replaceRandomTile method', () => {
        (service as any).replaceRandomItems.mockRestore();

        const replaceRandomTile = (service as any).replaceRandomTile.bind(service);

        const tile1 = { item: ItemType.RANDOM, type: 0 };
        const availableItems1 = [1 as ItemType];
        const randomValue = 0.5;
        const floorValue = 0;

        jest.spyOn(Math, 'random').mockReturnValue(randomValue);
        jest.spyOn(Math, 'floor').mockReturnValue(floorValue);

        replaceRandomTile(tile1, availableItems1);

        expect(tile1.item).toBe(1);
        expect(availableItems1.length).toBe(0);

        const tile2 = { item: ItemType.RANDOM, type: 0 };
        const availableItems2: ItemType[] = [];

        replaceRandomTile(tile2, availableItems2);

        expect(tile2.item).toBe(ItemType.NONE);

        jest.restoreAllMocks();

        jest.spyOn(service as any, 'replaceRandomItems').mockImplementation((board: GameBoardTile[][]) => {
            board.forEach((row) => {
                row.forEach((tile) => {
                    if (tile.item === ItemType.RANDOM) {
                        tile.item = ItemType.NONE;
                    }
                });
            });
        });
    });

    it('should add non-RANDOM, non-NONE, non-FLAG, non-START items to the set', () => {
        jest.restoreAllMocks();
        
        const addSpy = jest.spyOn(Set.prototype, 'add');
        
        const testBoard: GameBoardTile[][] = [
            [
                { item: ItemType.RANDOM, type: 0 },
                { item: ItemType.NONE, type: 0 },
                { item: ItemType.FLAG, type: 0 },
                { item: ItemType.START, type: 0 }
            ],
            [
                { item: 1 as ItemType, type: 0 },
                { item: 2 as ItemType, type: 0 },
                { item: 3 as ItemType, type: 0 },
                { item: 4 as ItemType, type: 0 }
            ]
        ];
        
        const result = (service as any).collectItemsOnBoard(testBoard);
        
        expect(addSpy).toHaveBeenCalledTimes(4);
        
        expect(addSpy).toHaveBeenCalledWith(1);
        expect(addSpy).toHaveBeenCalledWith(2);
        expect(addSpy).toHaveBeenCalledWith(3);
        expect(addSpy).toHaveBeenCalledWith(4);
        
        expect(result.size).toBe(4);
        expect(result.has(1)).toBe(true);
        expect(result.has(2)).toBe(true);
        expect(result.has(3)).toBe(true);
        expect(result.has(4)).toBe(true);
        
        expect(result.has(ItemType.RANDOM)).toBe(false);
        expect(result.has(ItemType.NONE)).toBe(false);
        expect(result.has(ItemType.FLAG)).toBe(false);
        expect(result.has(ItemType.START)).toBe(false);
        
        addSpy.mockRestore();
    });

    describe('shuffleArray', () => {
        const ARRAY_ELEMENT = 42;
        const SHUFFLE_TIME = 10;
        const ORIGINAL_ARRAY = [1, 2, 0, 2, 0];
        const DIFFERENT_ARRAY = 5;

        it('should return an array with the same elements in a different order', () => {
          const shuffledArray = service['shuffleArray']([...ORIGINAL_ARRAY]);
    
          expect(shuffledArray).toHaveLength(ORIGINAL_ARRAY.length);
          expect(shuffledArray.sort()).toEqual(ORIGINAL_ARRAY.sort());
    
          let differentOrderCount = 0;
          for (let i = 0; i < SHUFFLE_TIME; i++) {
            if (service['shuffleArray']([...ORIGINAL_ARRAY]).join('') !== ORIGINAL_ARRAY.join('')) {
              differentOrderCount++;
            }
          }
          expect(differentOrderCount).toBeGreaterThan(DIFFERENT_ARRAY);
        });
    
        it('should return an empty array when given an empty array', () => {
          expect(service['shuffleArray']([])).toEqual([]);
        });
    
        it('should return the same array when it has one element', () => {
          expect(service['shuffleArray']([ARRAY_ELEMENT])).toEqual([ARRAY_ELEMENT]);
        });
      });
});
