/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { Test, TestingModule } from '@nestjs/testing';
import { GameplayService } from './gameplay.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { CharacterMovementService } from '@app-server/services/character-movement/character-movement.service';
import { Server } from 'socket.io';
import { Coords, Player } from '@common/interfaces';
import { DiceOption, GameMode, ItemType, TileType } from '@common/constants';
import { Timer } from '@app-server/classes/timer';
import { RoomInfo } from '@app-server/classes/roomInfo';
import { GameBoardTile } from '@app-server/constants/interfaces';

describe('GameplayService', () => {
    let gameplayService: GameplayService;
    let roomService: jest.Mocked<RoomStateService>;
    let helperService: jest.Mocked<HelperService>;
    let movementService: jest.Mocked<CharacterMovementService>;
    const server = new Server();
    const RANDOM_VALUE = 0.6;
    const MOUVEMENT = 7;

    const basePlayer: Omit<Player, 'name' | 'score' | 'avatar' | 'attributes'> = {
        isOrganizer: false,
        isVirtual: false,
        isReady: false,
        isPlaying: true,
        isWinner: false,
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
        validMoves: {},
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
        deleteValidMoves: jest.fn(),
        setPlayer: jest.fn(),
        removePlayer: jest.fn(),
        getPlayerList: jest.fn().mockReturnValue([player, player2]),
        getBoardTile: jest.fn(),
        getPlayer: jest.fn(),
        getPlayerCoords: jest.fn(),
        getPlayerAttributes: jest.fn(),
        playerCount: 2,
        getPlayerData: jest.fn()
    };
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
            player3: { player: player3}
        },
        isFull: jest.fn().mockReturnValue(false),
        hasMinPlayers: jest.fn().mockReturnValue(true),
        deleteValidMoves: jest.fn(),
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
    };

    jest.mock('@app-server/classes/roomInfo', () => ({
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
                    },
                },
            ],
        }).compile();

        gameplayService = module.get<GameplayService>(GameplayService);
        roomService = module.get(RoomStateService);
        helperService = module.get(HelperService);
        movementService = module.get(CharacterMovementService);
    });

    it('should be defined', () => {
        expect(gameplayService).toBeDefined();
    });

    it('should set a player in the room', async () => {
        const roomId = 'room1';
        const gameInfoId = 'game123';
        const playerId = 'player1';
        roomService.createRoom.mockResolvedValue(roomInfoMock2);

        await gameplayService.setPlayer(player, playerId, gameInfoId, server, roomId);

        expect(roomService.createRoom).toHaveBeenCalledWith(gameInfoId, server, roomId);
        expect(roomInfoMock2.players[playerId]).toEqual({ player });
    });

    it('should start the game and return the correct game state', () => {
        const roomId = 'room1';
        jest.spyOn(gameplayService, 'findTurnOrder' as any).mockImplementation(() => ['player1', 'player2']);
        jest.spyOn(gameplayService, 'selectStartingPos' as any).mockImplementation(() => { return { x: 0, y: 0 }; });
        roomService.getRoomInfo.mockReturnValue(roomInfoMock2);

        const response = gameplayService.startGame(roomId);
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
        const speed = 5;
    
        gameplayService.processValidMoves(roomId, playerId, speed);
        expect(movementService.processValidMoves).toHaveBeenCalledWith(roomId, playerId, speed);
    });
    
    it('should update the turn and return the next active player ID', () => {
        const roomId = 'room1';
        roomService.getRoomInfo.mockReturnValue(roomInfoMock3);
        const result = gameplayService.beginTurn(roomId);
    
        expect(roomService.getRoomInfo).toHaveBeenCalledWith(roomId);
        expect(roomInfoMock3.currentTurn).toBe(1);
        expect(roomInfoMock3.getPlayer('player2').attributes.movement).toBe(MOUVEMENT);
        expect(result).toBe('player2');
    });

    it('should correctly iterate through players in the turn order until a player is ready', () => {
        const roomId = 'room1';
        roomService.getRoomInfo.mockReturnValue(roomInfoMock2);
        const nextPlayerId = gameplayService.beginTurn(roomId);
    
        expect(nextPlayerId).toBe('player2');
        expect(roomInfoMock2.currentTurn).toBe(1);
    });
    
    it('should sort players by speed and randomize order for equal speed', () => {
        roomService.getRoomInfo.mockReturnValue(roomInfoMock3);
        const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(RANDOM_VALUE); 
        (gameplayService as any).findTurnOrder(roomInfoMock3);
    
        expect(roomInfoMock3.turnOrder[0]).toBe('player3');
        expect(roomInfoMock3.turnOrder).toEqual(['player3', 'player1', 'player2']);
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
            deleteValidMoves: jest.fn(),
            setPlayer: jest.fn(),
            removePlayer: jest.fn(),
            getPlayerList: jest.fn().mockReturnValue([]),
            getBoardTile: jest.fn().mockReturnValue({ item: ItemType.START, playerId: null }),
            getPlayerCoords: jest.fn((id) => (
                playerPositions[id]
            )),
            getPlayerAttributes: jest.fn(),
            getPlayerData: jest.fn((id) => ({
                player: id === 'player1' ? player : id === 'player2' ? player2 : player3 ,
                coords: playerPositions[id],
            })),
        };
    
        const shuffledMock = jest.spyOn(helperService, 'shuffleArray').mockImplementation((arr) => arr.reverse());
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
});