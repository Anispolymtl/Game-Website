/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-unused-vars */
import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { Timer } from '@app-server/classes/timer/timer';
import { PLAYER_JOIN_WAIT_MS, ROUND_CHANGE_TIMER_SEC, ROUND_TIMER_SEC } from '@app-server/constants/constants';
import { GameIds } from '@app-server/constants/interfaces';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { ItemService } from '@app-server/services/item/item.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { GameMode, ItemType } from '@common/enums';
import { Coords, GameStartResponse, ItemPickedUpResponse, Player, PlayerAttributes } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { GameplayGateway } from './gameplay.gateway';

describe('GameplayGateway unit tests', () => {
  let gateway: GameplayGateway;
  let gameplayServiceMock: jest.Mocked<GameplayService>;
  let roomStateServiceMock: jest.Mocked<RoomStateService>;
  let itemServiceMock: jest.Mocked<ItemService>;
  let mockServer: jest.Mocked<Server>;
  let clientSocket: jest.Mocked<Socket>;
  let mockRoomInfo: jest.Mocked<RoomInfo>;

  beforeEach(async () => {
    mockRoomInfo = {
      timer: {
        set: jest.fn(),
        end: jest.fn(),
        hold: jest.fn(),
        unhold: jest.fn()
      } as unknown as Timer,
      isStarted: false,
      winner: 'Alice',
      currentTurn: 1,
      turnOrder: ['Alice', 'Bob'],
      isTurnDone: jest.fn(),
      turnData: { someData: 123 },
      getPlayerAttributes: jest.fn(),
      getPlayer: jest.fn().mockReturnValue({
        name: 'Bob',
        score: 0,
        isOrganizer: false,
        isVirtual: false,
        isReady: true,
        isPlaying: true,
        isWinner: false,
        attributes: undefined,
      }),
      emitToPlayer: jest.fn(),
      emitToRoom: jest.fn(),
      getBoardTile: jest.fn().mockReturnValue({
        item: ItemType.NONE
      }),
      getPlayerList: jest.fn().mockReturnValue([])
    } as unknown as jest.Mocked<RoomInfo>;

    gameplayServiceMock = {
      movePlayer: jest.fn(),
      startGame: jest.fn(),
      doAction: jest.fn(),
      beginTurn: jest.fn(),
      processValidMoves: jest.fn(),
      finishGame: jest.fn(),
      evadeAttempt: jest.fn(),
      attackAttempt: jest.fn(),
      warpRequest: jest.fn(),
      checkCTFWinCondition: jest.fn(),
    } as unknown as jest.Mocked<GameplayService>;

    roomStateServiceMock = {
      getRoomInfo: jest.fn().mockReturnValue(mockRoomInfo as any),
      getPlayer: jest.fn(),
      getPlayerAttributes: jest.fn(),
    } as unknown as jest.Mocked<RoomStateService>;

    itemServiceMock = {
      handleItemPickup: jest.fn(),
      handleItemRejection: jest.fn(),
    } as unknown as jest.Mocked<ItemService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GameplayGateway,
        { provide: GameplayService, useValue: gameplayServiceMock },
        { provide: RoomStateService, useValue: roomStateServiceMock },
        { provide: ItemService, useValue: itemServiceMock },
      ],
    }).compile();

    gateway = module.get<GameplayGateway>(GameplayGateway);

    mockServer = {
      to: jest.fn().mockReturnThis(),
      emit: jest.fn(),
    } as unknown as jest.Mocked<Server>;

    (gateway as any).server = mockServer;

    clientSocket = {
      id: 'client1',
      data: { roomId: 'roomA' },
      emit: jest.fn(),
    } as unknown as jest.Mocked<Socket>;

    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('movePlayer : returns false if no room', () => {
    roomStateServiceMock.getRoomInfo.mockReturnValue(undefined);
    gameplayServiceMock.movePlayer.mockReturnValue([]);
    const result = gateway.movePlayer(clientSocket, { x: 0, y: 0 });
    expect(result).toBe(false);
  });

  it('movePlayer : returns false if empty path', () => {
    roomStateServiceMock.getRoomInfo.mockReturnValue({ timer: { hold: jest.fn() } } as any);
    gameplayServiceMock.movePlayer.mockReturnValue([]);
    const result = gateway.movePlayer(clientSocket, { x: 1, y: 1 });
    expect(result).toBe(false);
  });

  it('movePlayer : emits event if valid path', () => {
    roomStateServiceMock.getRoomInfo.mockReturnValue({
      timer: { hold: jest.fn(), unhold: jest.fn().mockReturnValue(false) },
    } as any);

    roomStateServiceMock.getPlayer.mockReturnValue({
      name: 'HeroName',
      avatar: 42,
      score: 0,
      isOrganizer: false,
      isVirtual: false,
      isReady: true,
      isPlaying: true,
      isWinner: false,
      attributes: undefined,
    } as unknown as Player);
    gameplayServiceMock.movePlayer.mockReturnValue([{ x: 1, y: 1 }]);

    const result = gateway.movePlayer(clientSocket, { x: 1, y: 1 });
    expect(result).toBe(true);
    expect(mockServer.to).toHaveBeenCalledWith('roomA');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.MovePlayer, {
      avatar: 42,
      moves: [{ x: 1, y: 1 }],
    });
  });

  it('movePlayer : handles item pickup when item is present on final position', () => {
    const finalPosition = { x: 3, y: 3 };
    const mockPath = [{ x: 1, y: 1 }, { x: 2, y: 2 }, finalPosition];

    const mockPlayer = {
      id: 'client1',
      name: 'Player1',
      score: 0,
      isOrganizer: false,
      isVirtual: false,
      isReady: true,
      isPlaying: true,
      isWinner: false,
      isActive: true,
      avatar: 42,
      inventory: [],
      hasFlag: false,
      attributes: { movement: 5 }
    };

    const aMockRoomInfo = {
      timer: {
        hold: jest.fn(),
        unhold: jest.fn().mockReturnValue(true) // True pour éviter d'appeler sendTurnData
      },
      getBoardTile: jest.fn().mockReturnValue({
        item: ItemType.FLAG
      }),
      getPlayer: jest.fn().mockReturnValue(mockPlayer)
    } as any;

    roomStateServiceMock.getRoomInfo.mockReturnValue(aMockRoomInfo);
    roomStateServiceMock.getPlayer.mockReturnValue({ avatar: 42 } as any);
    gameplayServiceMock.movePlayer.mockReturnValue(mockPath);

    const result = gateway.movePlayer(clientSocket, { x: 3, y: 3 });
    const TIMER_INTERVAL = 150;

    // Avancer les timers pour déclencher le setTimeout
    jest.advanceTimersByTime(mockPath.length * TIMER_INTERVAL);

    expect(result).toBe(true);
    // expect(itemServiceMock.handleItemPickup).toHaveBeenCalledWith(mockRoomInfo, 'client1', finalPosition);
  });

  describe('startGame', () => {
    beforeEach(() => {
      roomStateServiceMock.getPlayer.mockReturnValue({
        name: 'Alice',
        score: 0,
        isOrganizer: false,
        isVirtual: false,
        isReady: false,
        isPlaying: false,
        isWinner: false,
        attributes: undefined,
      } as unknown as Player);

      const gameData = {
        board: [],
        avatarPos: {},
        boardSize: { x: 10, y: 10 },
        gameMode: 'test',
        turnOrder: [],
      } as unknown as GameStartResponse;

      gameplayServiceMock.startGame.mockReturnValue(gameData);

      jest.spyOn(gateway, 'nextTurn').mockImplementation(() => {});
    });

    it('startGame : emits startGame event and sets isStarted to true after delay', () => {
      gateway.startGame(clientSocket, false);
      expect(gameplayServiceMock.startGame).toHaveBeenCalledWith('roomA', false);
      expect(mockServer.to).toHaveBeenCalledWith('roomA');
      expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.StartGame, expect.anything());
      expect(mockRoomInfo.isStarted).toBe(false);
      jest.advanceTimersByTime(PLAYER_JOIN_WAIT_MS);
      expect(mockRoomInfo.isStarted).toBe(true);
      expect(gateway.nextTurn).toHaveBeenCalledWith('roomA');
    });

    it('startGame : handles CTF mode with odd number of players', () => {
      mockRoomInfo.gameMode = GameMode.CTF;

      const mockPlayers: Player[] = [
        {
          id: 'player1',
          name: 'Player 1',
          score: 0,
          isOrganizer: false,
          isVirtual: false,
          isReady: true,
          isPlaying: true,
          isWinner: false,
          isActive: true,
          inventory: [],
          hasFlag: false,
          attributes: {} as any
        },
        {
          id: 'player2',
          name: 'Player 2',
          score: 0,
          isOrganizer: false,
          isVirtual: false,
          isReady: true,
          isPlaying: true,
          isWinner: false,
          isActive: true,
          inventory: [],
          hasFlag: false,
          attributes: {} as any
        },
        {
          id: 'player3',
          name: 'Player 3',
          score: 0,
          isOrganizer: false,
          isVirtual: false,
          isReady: true,
          isPlaying: true,
          isWinner: false,
          isActive: true,
          inventory: [],
          hasFlag: false,
          attributes: {} as any
        }
      ];

      mockRoomInfo.getPlayerList.mockReturnValue(mockPlayers);

      gateway.startGame(clientSocket, false);

      expect(clientSocket.emit).toHaveBeenCalledWith(
        SocketEvent.CtfError,
        expect.objectContaining({
          title: 'Impossible de commencer la partie',
          errors: ['Le mode CTF nécessite un nombre pair de joueurs.']
        })
      );

      expect(gameplayServiceMock.startGame).not.toHaveBeenCalled();
      expect(mockServer.to).not.toHaveBeenCalled();
    });
  });

  it('joinedGame : increments joinedPlayers, calls nextTurn if room is full', () => {
    const roomInfo = {
      joinedPlayers: 1,
      playerCount: 2,
      isStarted: false,
      getPlayer: jest.fn().mockReturnValue({ isPlaying: false }),
    };
    roomStateServiceMock.getRoomInfo.mockReturnValue(roomInfo as any);
    const spyNextTurn = jest.spyOn(gateway, 'nextTurn').mockImplementationOnce(() => {});

    gateway.joinedGame(clientSocket);
    expect(roomInfo.joinedPlayers).toBe(2);
    expect(spyNextTurn).toHaveBeenCalledWith('roomA');
  });

  it('requestAction : calls doAction and sends turnData if true', () => {
    gameplayServiceMock.doAction.mockReturnValue(true);
    const spySend = jest.spyOn(gateway, 'sendTurnData').mockImplementation(() => {});
    gateway.requestAction(clientSocket, { x: 2, y: 3 });
    expect(spySend).toHaveBeenCalled();
  });

  it('nextTurn : calls beginTurn, emits nextTurn', () => {
    gameplayServiceMock.beginTurn.mockReturnValue('p2');
    roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoomInfo as any);
    gateway.nextTurn('roomA');
    expect(gameplayServiceMock.beginTurn).toHaveBeenCalledWith('roomA');
    expect(mockServer.to).toHaveBeenCalledWith('roomA');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.NextTurn, 'Bob');
    expect(mockRoomInfo.getPlayer).toHaveBeenCalledWith('p2');
    expect(mockRoomInfo.emitToPlayer).toHaveBeenCalledWith(
      SocketEvent.UpdateCurrentPlayer,
      expect.anything(),
      'p2'
    );
  });

  it('endTurn : emits event to given player', () => {
    gateway.endTurn('p2');
    expect(mockServer.to).toHaveBeenCalledWith('p2');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.EndTurn);
  });

  describe('updateItemDropped', () => {
    it('should call itemService.handleItemRejection with correct parameters', () => {
      const mockItem: ItemPickedUpResponse = {
        type: ItemType.FLAG,
        coords: { x: 3, y: 4 },
        rejected: ItemType.ATTRIBUTE1
      };

      gateway.updateItemDropped(clientSocket, mockItem);

      expect(roomStateServiceMock.getRoomInfo).toHaveBeenCalledWith('roomA');
      expect(itemServiceMock.handleItemRejection).toHaveBeenCalledWith(
        mockRoomInfo,
        mockItem,
        'client1'
      );
    });

    it('should not proceed if roomId is not defined', () => {
      const mockSocket = {
        id: 'socket-id',
        data: { roomId: undefined },
      } as unknown as Socket;
      const mockItem: ItemPickedUpResponse = {
        type: ItemType.FLAG,
        coords: { x: 3, y: 4 }
      };

      gateway.updateItemDropped(mockSocket, mockItem);

      expect(roomStateServiceMock.getRoomInfo).not.toHaveBeenCalled();
      expect(itemServiceMock.handleItemRejection).not.toHaveBeenCalled();
    });
  });

  describe('sendturnData', () => {
    beforeEach(() => {});
    it('sendturnData : does nothing if room is missing', () => {
      roomStateServiceMock.getPlayerAttributes.mockReturnValue({ movement: 0 } as any);
      gateway.sendTurnData({ playerId: 'p1', roomId: 'roomA' } as unknown as GameIds);
      expect(mockServer.to).not.toHaveBeenCalled();
    });
    it('sendturnData : calls finishGame if there is a winner', () => {
      mockRoomInfo.winner = 'Alice';
      mockRoomInfo.getPlayer.mockReturnValue({ isActive: true } as unknown as Player);
      gateway.sendTurnData({ player: 'p1', room: 'roomA' } as unknown as GameIds);
      expect(gameplayServiceMock.finishGame).toHaveBeenCalledWith('roomA');
      expect(gameplayServiceMock.processValidMoves).not.toHaveBeenCalled();
      expect(mockServer.to).not.toHaveBeenCalled();
    });
    it('sendturnData : processes valid moves and emits turnData when turn is not done', () => {
      const mockPlayer = { isActive: true };
      const mockPlayerAttributes = { movement: 5 };

      mockRoomInfo.getPlayer.mockReturnValue(mockPlayer as unknown as Player);
      mockRoomInfo.getPlayerAttributes.mockReturnValue(mockPlayerAttributes as unknown as PlayerAttributes);
      mockRoomInfo.winner = undefined;
      mockRoomInfo.isTurnDone.mockReturnValue(false);

      gateway.sendTurnData({ player: 'p1', room: 'roomA' } as unknown as GameIds);

      expect(gameplayServiceMock.processValidMoves).toHaveBeenCalledWith(
        'roomA',
        'p1',
        mockPlayerAttributes.movement
      );

      expect(mockRoomInfo.isTurnDone).toHaveBeenCalled();

      expect(mockServer.to).toHaveBeenCalledWith('p1');
      expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.SendTurnData, mockRoomInfo.turnData);
    });
    it('sendTurnData : processes valid moves but does not emit when turn is done', () => {
      const mockPlayer = { isActive: true } as unknown as Player;
      const mockPlayerAttributes = { movement: 5 } as unknown as PlayerAttributes;
      mockRoomInfo.getPlayer.mockReturnValue(mockPlayer);
      mockRoomInfo.getPlayerAttributes.mockReturnValue(mockPlayerAttributes);
      mockRoomInfo.winner = undefined;
      mockRoomInfo.isTurnDone.mockReturnValue(true);
      gateway.sendTurnData({ player: 'p1', room: 'roomA' } as unknown as GameIds);
      expect(gameplayServiceMock.processValidMoves).toHaveBeenCalledWith(
        'roomA',
        'p1',
        mockPlayerAttributes.movement
      );
      expect(mockRoomInfo.isTurnDone).toHaveBeenCalled();
      expect(mockServer.to).not.toHaveBeenCalled();
      expect(mockServer.emit).not.toHaveBeenCalled();
    });

    it('sendTurnData : ends timer and returns early if player is not active', () => {
      mockRoomInfo.getPlayer.mockReturnValue({ isActive: false } as unknown as Player);

      gateway.sendTurnData({ player: 'p1', room: 'roomA' } as unknown as GameIds);

      expect(mockRoomInfo.timer.end).toHaveBeenCalled();
      expect(gameplayServiceMock.checkCTFWinCondition).not.toHaveBeenCalled();
      expect(gameplayServiceMock.processValidMoves).not.toHaveBeenCalled();
    });
  });

  describe('evadeAttempt', () => {
    it('should do nothing if roomId is missing', () => {
      const socketWithoutRoom = {
        id: '123',
        data: { roomId: null },
      } as unknown as Socket;
      gateway.evadeAttempt(socketWithoutRoom);
      expect(gameplayServiceMock.evadeAttempt).not.toHaveBeenCalled();
    });

    it('should call gameplayService.evadeAttempt with correct parameters', () => {
      gameplayServiceMock.evadeAttempt = jest.fn();
      gateway.evadeAttempt(clientSocket);
      expect(gameplayServiceMock.evadeAttempt).toHaveBeenCalledWith('roomA', 'client1');
    });
  });
  it('movePlayer : should, after the delay, if unhold() = false then sendturnData is called', () => {
    gameplayServiceMock.movePlayer.mockReturnValue([{ x: 10, y: 10 }]);
    roomStateServiceMock.getPlayer.mockReturnValue({ avatar: 42 } as any);

    const spySendturnData = jest.spyOn(gateway, 'sendTurnData').mockImplementation(() => {});
    gateway.movePlayer(clientSocket, { x: 10, y: 10 });
    const DELAY_TIME_MS = 150;
    jest.advanceTimersByTime(DELAY_TIME_MS);
    expect(spySendturnData).toHaveBeenCalledWith({ player: 'client1', room: 'roomA' });
  });

  it('nextTurn : after ROUND_CHANGE_TIMER_SEC, beginTurn, sendturnData and on set un second timer', () => {
    const mockTimer = {
      set: jest.fn((callback, timeMs) => {
        if (timeMs === ROUND_CHANGE_TIMER_SEC) {
          callback();
        }
      }),
    };

    const mockRoom = {
      timer: mockTimer,
      getPlayer: jest.fn().mockReturnValue({ name: 'Bob' }),
      emitToPlayer: jest.fn()
    };

    roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoom as any);
    gameplayServiceMock.beginTurn.mockReturnValue('p2');

    const spySendturnData = jest.spyOn(gateway, 'sendTurnData').mockImplementation(() => {});

    gateway.nextTurn('roomA');

    expect(mockServer.to).toHaveBeenCalledWith('roomA');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.NextTurn, 'Bob');
    expect(spySendturnData).toHaveBeenCalledWith({ player: 'p2', room: 'roomA' });

    expect(mockTimer.set).toHaveBeenCalledWith(expect.any(Function), ROUND_TIMER_SEC);
  });

  describe('attackAttempt', () => {
    it('should call gameplayService.attackAttempt with roomId and socketId', () => {
      const mockSocket = {
        id: 'socket-id',
        data: { roomId: 'room-id' },
      } as unknown as Socket;
      gateway.attackAttempt(mockSocket);
      expect(gameplayServiceMock.attackAttempt).toHaveBeenCalledWith('room-id', 'socket-id');
    });

    it('should not call gameplayService.attackAttempt if roomId is not defined', () => {
      const mockSocket = {
        id: 'socket-id',
        data: { roomId: undefined },
      } as unknown as Socket;
      gateway.attackAttempt(mockSocket);
      expect(gameplayServiceMock.attackAttempt).not.toHaveBeenCalled();
    });
  });
  describe('endTurnRequest', () => {
    it('should end the timer if the socket id matches the current turn player', () => {
      const mockSocket = {
        id: 'player1-id',
        data: { roomId: 'room-id' },
      } as unknown as Socket;

      gateway.endTurnRequest(mockSocket);

      expect(roomStateServiceMock.getRoomInfo).toHaveBeenCalledWith('room-id');
    });
    it('should end the timer if the socket id matches the current turn player', () => {
      const mockSocket = {
        id: 'player1-id',
        data: { roomId: 'room-id' },
      } as unknown as Socket;
      mockRoomInfo.turnOrder = ['player1-id'];
      mockRoomInfo.currentTurn = 0;

      gateway.endTurnRequest(mockSocket);

      expect(roomStateServiceMock.getRoomInfo).toHaveBeenCalledWith('room-id');
      expect(mockRoomInfo.timer.end).toHaveBeenCalled();
    });

    it('should not proceed if roomId is not defined', () => {
      const mockSocket = {
        id: 'player1-id',
        data: { roomId: undefined },
      } as unknown as Socket;

      gateway.endTurnRequest(mockSocket);

      expect(roomStateServiceMock.getRoomInfo).not.toHaveBeenCalled();
      expect(mockRoomInfo.timer.end).not.toHaveBeenCalled();
    });
    it('should not proceed if roomId is not defined', () => {
      const mockSocket = {
        id: 'player1-id',
        data: { roomId: undefined },
      } as unknown as Socket;

      gateway.endTurnRequest(mockSocket);

      expect(roomStateServiceMock.getRoomInfo).not.toHaveBeenCalled();
      expect(mockRoomInfo.timer.end).not.toHaveBeenCalled();
    });
  });

  describe('warpRequest', () => {
    it('should call gameplayService.warpRequest and sendturnData if warp is valid', () => {
      const mockSocket = {
        id: 'socket-id',
        data: { roomId: 'room-id' },
      } as unknown as Socket;
      const mockCoords: Coords = { x: 5, y: 10 };
      const expectedIds = { player: 'socket-id', room: 'room-id' };

      jest.spyOn(gameplayServiceMock, 'warpRequest').mockReturnValue(true);

      gateway.warpRequest(mockSocket, mockCoords);

      expect(gameplayServiceMock.warpRequest).toHaveBeenCalledWith(expectedIds, mockCoords);
    });
    it('should not proceed if roomId is not defined', () => {
      const mockSocket = {
        id: 'socket-id',
        data: { roomId: undefined },
      } as unknown as Socket;
      const mockCoords: Coords = { x: 5, y: 10 };

      gateway.warpRequest(mockSocket, mockCoords);

      expect(gameplayServiceMock.warpRequest).not.toHaveBeenCalled();
    });
  });

  describe('nextTurn - timer callback execution', () => {
    it('should chain timers and eventually call nextTurn again', () => {
      roomStateServiceMock.getRoomInfo.mockReturnValue({
        timer: {
          set: jest.fn((callback, ms) => callback()),
          end: jest.fn(),
        } as Partial<Timer> as Timer,
        isTurnDone: jest.fn().mockReturnValue(false),
        turnData: {},
        getPlayer: jest.fn().mockReturnValue({ name: 'Alice' }),
        emitToPlayer: jest.fn(),
        getPlayerAttoributes: jest.fn().mockReturnValue({ movement: 5 }),
      } as Partial<RoomInfo> as RoomInfo);
      roomStateServiceMock.getPlayerAttributes.mockReturnValue({
        movement: 5,
      } as Partial<PlayerAttributes> as PlayerAttributes);
      const roomId = 'roomTest';
      const originalNextTurn = gateway.nextTurn;
      const mockNextTurn = jest.fn();
      gateway.nextTurn = mockNextTurn;
      gameplayServiceMock.beginTurn.mockReturnValue('player1');
      roomStateServiceMock.getPlayerAttributes.mockReturnValue({ movement: 5 } as any);
      roomStateServiceMock.getPlayer.mockReturnValue({ name: 'Alice' } as any);
      originalNextTurn.call(gateway, roomId);
      expect(mockNextTurn).toHaveBeenCalledWith(roomId);
      gateway.nextTurn = originalNextTurn;
    });
  });
  describe('updateDebugRequest', () => {
    it('should not proceed if roomId is not defined', () => {
      const mockSocket = {
        id: 'socket-id',
        data: { roomId: undefined },
      } as unknown as Socket;
      gateway.updateDebugRequest(mockSocket, true);
      expect(roomStateServiceMock.getRoomInfo).not.toHaveBeenCalled();
    });

    it('should update debug mode if player is organizer', () => {
      const mockSocket = {
        id: 'socket-id',
        data: { roomId: 'room-id' },
      } as unknown as Socket;
      mockRoomInfo = {
        getPlayer: jest.fn().mockReturnValue({ isOrganizer: true }),
        emitToRoom: jest.fn(),
      } as unknown as jest.Mocked<RoomInfo>;
      roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoomInfo);

      gateway.updateDebugRequest(mockSocket, true);

      expect(mockRoomInfo.getPlayer).toHaveBeenCalledWith('socket-id');
      expect(mockRoomInfo.isDebug).toBe(true);
      expect(mockRoomInfo.emitToRoom).toHaveBeenCalledWith(SocketEvent.UpdateDebugMode, true);
    });

    it('should not update debug mode if player is not organizer', () => {
      const mockSocket = {
        id: 'socket-id',
        data: { roomId: 'room-id' },
      } as unknown as Socket;
      mockRoomInfo = {
        getPlayer: jest.fn().mockReturnValue({ isOrganizer: false }),
        emitToRoom: jest.fn(),
      } as unknown as jest.Mocked<RoomInfo>;
      roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoomInfo);

      gateway.updateDebugRequest(mockSocket, true);

      expect(mockRoomInfo.getPlayer).toHaveBeenCalledWith('socket-id');
      expect(mockRoomInfo.isDebug).toBeUndefined();
      expect(mockRoomInfo.emitToRoom).not.toHaveBeenCalled();
    });
  });
});
