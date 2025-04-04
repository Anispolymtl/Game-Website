import { GameBoardTile, PlayerData } from '@app-server/constants/interfaces';
import { GameMode } from '@common/constants';
import { Coords, GameInfo, Player, turnData } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Server } from 'socket.io';
import { RoomInfo } from './roomInfo';

describe('RoomInfo', () => {
    let roomInfo: RoomInfo;
    let mockServer: Server;
    let gameInfo: GameInfo;
    let roomId: string;
    let mockBoard: GameBoardTile[][];

    beforeEach(async () => {
        mockBoard = [
            [
                { type: 'tile00' } as unknown as GameBoardTile,
                { type: 'tile01' } as unknown as GameBoardTile,
                { type: 'tile02' } as unknown as GameBoardTile
                { type: 'tile00' } as unknown as GameBoardTile,
                { type: 'tile01' } as unknown as GameBoardTile,
                { type: 'tile02' } as unknown as GameBoardTile
            ],
            [
                { type: 'tile10' } as unknown as GameBoardTile,
                { type: 'tile11' } as unknown as GameBoardTile,
                { type: 'tile12' } as unknown as GameBoardTile
                { type: 'tile10' } as unknown as GameBoardTile,
                { type: 'tile11' } as unknown as GameBoardTile,
                { type: 'tile12' } as unknown as GameBoardTile
            ]
        ];

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
            sockets: {},
            engine: {},
            httpServer: {},
            _parser: {}
        } as unknown as Server;

        roomId = '9999';

        gameInfo = {
            gameMode: GameMode.NORMAL,
            board: mockBoard,
            _id: '123',
            name: 'Test Game',
            visibility: true,
            description: 'Test Description',
            size: 'SMALL',
            size: 'SMALL',
        } as Partial<GameInfo> as GameInfo;

        roomInfo = new RoomInfo(gameInfo, mockServer, roomId);
    });


    describe('isfull', () => {
        describe('isfull', () => {
            it('should return true when the room is full', () => {
                roomInfo.maxPlayers = 2;
                const mockPlayers: Player[] = [{} as unknown as Player, {} as unknown as Player];
                const mockPlayers: Player[] = [{} as unknown as Player, {} as unknown as Player];
                roomInfo.setPlayer('player1', mockPlayers[0]);
                roomInfo.setPlayer('player2', mockPlayers[1]);

                jest.spyOn(roomInfo, 'isFull');
                expect(roomInfo.isFull()).toBe(true);
            });
            it('should return false when the room is not full', () => {
                expect(roomInfo.isFull()).toBe(false);
            });
        });

        describe('emitToRoom', () => {
            it('should call the server.to method with the correct roomId', () => {
                describe('emitToRoom', () => {
                    it('should call the server.to method with the correct roomId', () => {
                        roomInfo.emitToRoom(SocketEvent.endTurn, roomInfo);
                        expect(mockServer.to).toHaveBeenCalledWith(roomId);
                        expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.endTurn, roomInfo);
                    });
                });

                describe('getActivePlayerCount', () => {
                    it('should return the number of active players', () => {
                        const mockPlayers: Player[] = [{ isActive: true } as unknown as Player, { isActive: true } as unknown as Player];
                        const mockPlayers: Player[] = [{ isActive: true } as unknown as Player, { isActive: true } as unknown as Player];
                        roomInfo.setPlayer('player1', mockPlayers[0]);
                        roomInfo.setPlayer('player2', mockPlayers[1]);
                        expect(roomInfo.activePlayerCount).toBe(2);
                    });
                    it('should return 0 when there are no active players', () => {
                        expect(roomInfo.activePlayerCount).toBe(0);
                    });
                });

                describe('isTurnDone', () => {
                    it('should return true when all moves and actions have been made', () => {
                        const turnDataMock = { moves: [], actions: [] } as unknown as turnData;
                        const turnDataMock = { moves: [], actions: [] } as unknown as turnData;
                        roomInfo.turnData = turnDataMock;
                        expect(roomInfo.isTurnDone()).toBe(true);
                    });
                    it('should return false when there are still moves or actions to be made', () => {
                        const actionDataMock: Coords[] = [{ x: 1, y: 2 }];
                        const turnDataMock = { moves: {}, actions: actionDataMock } as unknown as turnData;
                        const actionDataMock: Coords[] = [{ x: 1, y: 2 }];
                        const turnDataMock = { moves: {}, actions: actionDataMock } as unknown as turnData;
                        roomInfo.turnData = turnDataMock;
                        expect(roomInfo.isTurnDone()).toBe(false);
                    });
                });

                describe('getActivePlayerIds', () => {
                    it('should return the active playerIds', () => {
                        const mockPlayers: Player[] = [
                            { id: 'player1', isActive: true } as unknown as Player,
                            { id: 'player2', isActive: true } as unknown as Player
            const mockPlayers: Player[] = [
                            { id: 'player1', isActive: true } as unknown as Player,
                            { id: 'player2', isActive: true } as unknown as Player
                        ];
                        roomInfo.setPlayer('player1', mockPlayers[0]);
                        roomInfo.setPlayer('player2', mockPlayers[1]);
                        expect(roomInfo.getActivePlayerIds()).toEqual(['player1', 'player2']);
                    });
                    it('should return an empty array when there are no active players', () => {
                        expect(roomInfo.getActivePlayerIds()).toEqual([]);
                    });
                });

                describe('setPlayer', () => {
                    it('should add the player to the players object', () => {
                        const mockPlayer: Player = {
                            id: 'player1',
                            isPlaying: true,
                            name: '',
                            score: 0,
                            isOrganizer: false,
                            isVirtual: false,
                            isReady: false,
                            isWinner: false,
                            attributes: undefined,
                            isActive: false,
                            inventory: []
                        };
                        roomInfo.setPlayer('player1', mockPlayer);
                        expect(roomInfo.players['player1'].player).toBe(mockPlayer);
                    });
                });
                describe('removePlayer', () => {
                    it('should remove an existing player and return true', () => {
                        const mockPlayer: Player = { id: 'player1', isPlaying: true } as Player;
                        roomInfo.setPlayer('player1', mockPlayer);

                        const result = roomInfo.removePlayer('player1');
                        expect(result).toBe(true);
                        expect(roomInfo.players['player1']).toBeUndefined();
                    });

                    it('should return false if the player does not exist', () => {
                        const result = roomInfo.removePlayer('nonexistent');
                        expect(result).toBe(false);
                    });
                });

                describe('getPlayerList', () => {
                    it('should return a list of all players', () => {
                        const mockPlayer1: Player = { id: 'player1', isPlaying: true } as Player;
                        const mockPlayer2: Player = { id: 'player2', isPlaying: true } as Player;

                        roomInfo.setPlayer('player1', mockPlayer1);
                        roomInfo.setPlayer('player2', mockPlayer2);

                        const playerList = roomInfo.getPlayerList();
                        expect(playerList).toEqual([mockPlayer1, mockPlayer2]);
                    });

                    it('should return an empty list if no players are present', () => {
                        const playerList = roomInfo.getPlayerList();
                        expect(playerList).toEqual([]);
                    });
                });
                describe('isPreStartEmpty', () => {
                    it('should return true when the room is not started and has no players', () => {
                        roomInfo.isStarted = false;
                        // No need to add players
                        expect(roomInfo.isPreStartEmpty()).toBe(true);
                    });
                    describe('isPreStartEmpty', () => {
                        it('should return true when the room is not started and has no players', () => {
                            roomInfo.isStarted = false;
                            // No need to add players
                            expect(roomInfo.isPreStartEmpty()).toBe(true);
                        });

                        it('should return false when the room is started', () => {
                            roomInfo.isStarted = true;
                            expect(roomInfo.isPreStartEmpty()).toBe(false);
                        });
                        it('should return false when the room is started', () => {
                            roomInfo.isStarted = true;
                            expect(roomInfo.isPreStartEmpty()).toBe(false);
                        });

                        it('should return false when the room has players', () => {
                            roomInfo.isStarted = false;
                            const mockPlayer: Player = { id: 'player1' } as Player;
                            roomInfo.setPlayer('player1', mockPlayer);
                            expect(roomInfo.isPreStartEmpty()).toBe(false);
                        });
                    });
                    describe('id getter', () => {
                        it('should return the roomId', () => {
                            expect(roomInfo.id).toBe(roomId);
                        });
                    });
                    it('should return false when the room has players', () => {
                        roomInfo.isStarted = false;
                        const mockPlayer: Player = { id: 'player1' } as Player;
                        roomInfo.setPlayer('player1', mockPlayer);
                        expect(roomInfo.isPreStartEmpty()).toBe(false);
                    });
                });
                describe('id getter', () => {
                    it('should return the roomId', () => {
                        expect(roomInfo.id).toBe(roomId);
                    });
                });

                describe('getBoardTile', () => {
                    it('should return the correct board tile based on coords', () => {
                        const tile = roomInfo.getBoardTile({ x: 1, y: 0 });
                        expect(tile.type).toBe('tile01');
                    });
                });

                describe('getPlayer', () => {
                    it('should return the player object if it exists', () => {
                        const mockPlayer: Player = { id: 'player1', isPlaying: true } as Player;
                        roomInfo.setPlayer('player1', mockPlayer);

                        const retrievedPlayer = roomInfo.getPlayer('player1');
                        expect(retrievedPlayer).toBe(mockPlayer);
                    });

                    it('should throw an error if the player does not exist', () => {
                        expect(() => roomInfo.getPlayer('invalid')).toThrow();
                    });
                });

                describe('getPlayerCoords', () => {
                    it('should return the player coords if they exist', () => {
                        roomInfo.players['player1'] = {
                            player: { id: 'player1', isPlaying: true } as Player,
                            coords: { x: 5, y: 10 },
                        } as unknown as PlayerData;

                        const coords = roomInfo.getPlayerCoords('player1');
                        expect(coords).toEqual({ x: 5, y: 10 });
                    });

                    it('should return undefined if the player has no coords set', () => {
                        roomInfo.setPlayer('player2', { id: 'player2' } as Player);
                        const coords = roomInfo.getPlayerCoords('player2');
                        expect(coords).toBeUndefined();
                    });

                    it('should throw an error if the player does not exist', () => {
                        expect(() => roomInfo.getPlayerCoords('invalid')).toThrow();
                    });
                });

                describe('getPlayerAttributes', () => {
                    it('should return the player attributes if they exist', () => {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const mockAttributes = { speed: 10, strength: 5 } as any;
                        const mockAttributes = { speed: 10, strength: 5 } as any;
                        roomInfo.setPlayer('player1', {
                            id: 'player1',
                            attributes: mockAttributes,
                        } as Player);

                        const attrs = roomInfo.getPlayerAttributes('player1');
                        expect(attrs).toEqual(mockAttributes);
                    });

                    it('should return undefined if the player has no attributes', () => {
                        roomInfo.setPlayer('player2', { id: 'player2' } as Player);
                        const attrs = roomInfo.getPlayerAttributes('player2');
                        expect(attrs).toBeUndefined();
                    });

                    it('should throw an error if the player does not exist', () => {
                        expect(() => roomInfo.getPlayerAttributes('invalid')).toThrow();
                    });
                });

                describe('getPlayerData', () => {
                    it('should return the PlayerData if the player exists', () => {
                        const playerData: PlayerData = {
                            player: { id: 'player1' } as Player,
                            coords: undefined,
                        };
                        roomInfo.players['player1'] = playerData;
                        expect(roomInfo.getPlayerData('player1')).toBe(playerData);
                    });

                    it('should return undefined if the player does not exist', () => {
                        expect(roomInfo.getPlayerData('invalid')).toBeUndefined();
                    });
                });
                describe('emitToCombat', () => {
                    it('should emit an event to each player in the combat order', () => {
                        const playerIds = ['player1', 'player2', 'player3'];
                        roomInfo.combatOrder = playerIds;
                        roomInfo.emitToCombat(SocketEvent.combatInfo, 'combat data');
                        playerIds.forEach((playerId) => {
                            expect(mockServer.to).toHaveBeenCalledWith(playerId);
                        });
                        expect(mockServer.emit).toHaveBeenCalledTimes(playerIds.length);
                        expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.combatInfo, 'combat data');
                    });
                });
                describe('isPostStartEmpty', () => {
                    const mockPlayer1: Player = { id: 'player1', isActive: true } as Player;
                    const mockPlayer2: Player = { id: 'player2', isActive: true } as Player;
                    it('should return true when the room is started and has one active player', () => {
                        roomInfo.isStarted = true;
                        roomInfo.setPlayer('player1', mockPlayer1);
                        expect(roomInfo.isPostStartEmpty()).toBe(true);
                    });


                    it('should return true when the room is started and has no active players', () => {
                        roomInfo.isStarted = true;
                        const mockPlayer: Player = { id: 'player1', isActive: false } as Player;
                        roomInfo.setPlayer('player1', mockPlayer);


                        expect(roomInfo.isPostStartEmpty()).toBe(true);
                    });


                    it('should return false when the room is started and has more than one active player', () => {
                        roomInfo.isStarted = true;


                        roomInfo.setPlayer('player1', mockPlayer1);
                        roomInfo.setPlayer('player2', mockPlayer2);


                        expect(roomInfo.isPostStartEmpty()).toBe(false);
                    });


                    it('should return false when the room is not started, regardless of player count', () => {
                        roomInfo.isStarted = false;
                        roomInfo.setPlayer('player1', mockPlayer1);
                        roomInfo.setPlayer('player2', mockPlayer2);


                        expect(roomInfo.isPostStartEmpty()).toBe(false);
                    });
                });
                describe('emitToPlayer', () => {
                    it('should emit an event to a specific player', () => {
                        const playerId = 'player123';
                        const testData = { message: 'test message' };


                        roomInfo.emitToPlayer(SocketEvent.endTurn, testData, playerId);


                        expect(mockServer.to).toHaveBeenCalledWith(playerId);
                        expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.endTurn, testData);
                    });


                    it('should work with different event types and data', () => {
                        const playerId = 'player456';
                        const testData = 'string data';


                        roomInfo.emitToPlayer(SocketEvent.kickedFromGame, testData, playerId);


                        expect(mockServer.to).toHaveBeenCalledWith(playerId);
                        expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.kickedFromGame, testData);
                    });
                });
            });
        });
    });
});
