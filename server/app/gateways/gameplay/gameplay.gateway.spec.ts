import { Test, TestingModule } from '@nestjs/testing';
import { Socket, Server } from 'socket.io';
import { GameplayGateway } from './gameplay.gateway';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { SocketEvent } from '@common/socket-events';
import { PLAYER_JOIN_WAIT_MS, ROUND_CHANGE_TIMER_SEC, ROUND_TIMER_SEC } from '@app-server/constants/constants';
import { PlayerAttributes } from '@common/interfaces';
import { Timer } from '@app-server/classes/timer';
import { RoomInfo } from '@app-server/classes/roomInfo';


describe('GameplayGateway (Minimal Tests)', () => {
  let gateway: GameplayGateway;
  let gameplayServiceMock: jest.Mocked<GameplayService>;
  let roomStateServiceMock: jest.Mocked<RoomStateService>;
  let mockServer: jest.Mocked<Server>;
  let clientSocket: jest.Mocked<Socket>;

  beforeEach(async () => {
    gameplayServiceMock = {
      movePlayer: jest.fn(),
      startGame: jest.fn(),
      doAction: jest.fn(),
      beginTurn: jest.fn(),
      processValidMoves: jest.fn(),
    } as unknown as jest.Mocked<GameplayService>;

    roomStateServiceMock = {
      getRoomInfo: jest.fn(),
      getPlayer: jest.fn(),
      getPlayerAttributes: jest.fn(),
    } as unknown as jest.Mocked<RoomStateService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GameplayGateway,
        { provide: GameplayService, useValue: gameplayServiceMock },
        { provide: RoomStateService, useValue: roomStateServiceMock },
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
    jest.restoreAllMocks(); // Restaure les implémentations originales
    jest.useRealTimers();
  });

  it('movePlayer -> returns false if no room', () => {
    roomStateServiceMock.getRoomInfo.mockReturnValue(undefined);
    gameplayServiceMock.movePlayer.mockReturnValue([]); 
    const result = gateway.movePlayer(clientSocket, { x: 0, y: 0 });
    expect(result).toBe(false);
  });

  it('movePlayer -> returns false if empty path', () => {
    roomStateServiceMock.getRoomInfo.mockReturnValue({ timer: { hold: jest.fn() } } as any);
    gameplayServiceMock.movePlayer.mockReturnValue([]);
    const result = gateway.movePlayer(clientSocket, { x: 1, y: 1 });
    expect(result).toBe(false);
  });

  it('movePlayer -> emits event if valid path', () => {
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
    });
    gameplayServiceMock.movePlayer.mockReturnValue([{ x: 1, y: 1 }]);
  
    const result = gateway.movePlayer(clientSocket, { x: 1, y: 1 });
    expect(result).toBe(true);
    expect(mockServer.to).toHaveBeenCalledWith('roomA');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.movePlayer, {
      avatar: 42,
      moves: [{ x: 1, y: 1 }],
    });
  });

  it('startGame -> emits startGame event (premier test)', () => {
    const mockRoom = {
      isStarted: false,
      timer: { set: jest.fn() },
      isTurnDone: jest.fn().mockReturnValue(false),
      turnData: {},
    };
    roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoom as any);
  
    gameplayServiceMock.startGame.mockReturnValue({
      board: [],
      avatarPos: {},
      boardSize: { x: 10, y: 10 },
      gameMode: 'test',
      turnOrder: [],
    } as any);
  
    roomStateServiceMock.getPlayer.mockReturnValue({
      name: 'Alice',
      score: 0,
      isOrganizer: false,
      isVirtual: false,
      isReady: false,
      isPlaying: false,
      isWinner: false,
      attributes: undefined,
    });
  
    gateway.startGame(clientSocket);
  
    expect(mockServer.to).toHaveBeenCalledWith('roomA');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.startGame, expect.anything());
  
    jest.advanceTimersByTime(PLAYER_JOIN_WAIT_MS);
    expect(mockRoom.isStarted).toBe(true);
  });

  it('startGame -> emits startGame event (deuxième test)', () => {
    const mockRoom = {
      isStarted: false,
      timer: { set: jest.fn() },
      isTurnDone: jest.fn().mockReturnValue(false),
      turnData: {},
    };
    roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoom as any);
    gameplayServiceMock.startGame.mockReturnValue({
      board: [],
      avatarPos: {},
      boardSize: { x: 10, y: 10 },
      gameMode: 'test',
      turnOrder: [],
    } as any);
   
    roomStateServiceMock.getPlayer.mockReturnValue({
      name: 'Alice',
      score: 0,
      isOrganizer: false,
      isVirtual: false,
      isReady: false,
      isPlaying: false,
      isWinner: false,
      attributes: undefined,
    });
  
    gateway.startGame(clientSocket);
    expect(mockServer.to).toHaveBeenCalledWith('roomA');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.startGame, expect.anything());
  
    jest.advanceTimersByTime(PLAYER_JOIN_WAIT_MS);
    expect(mockRoom.isStarted).toBe(true);
  });

  it('joinedGame -> increments joinedPlayers, calls nextTurn if room is full', () => {
    const roomInfo = {
      joinedPlayers: 1,
      playerCount: 2,
      isStarted: false,
      getPlayer: jest.fn().mockReturnValue({ isPlaying: false }),
    };
    roomStateServiceMock.getRoomInfo.mockReturnValue(roomInfo as any);
    // Utilisation de mockImplementationOnce pour ne mocker qu'une fois nextTurn
    const spyNextTurn = jest.spyOn(gateway, 'nextTurn').mockImplementationOnce(() => {});
  
    gateway.joinedGame(clientSocket);
    expect(roomInfo.joinedPlayers).toBe(2);
    expect(spyNextTurn).toHaveBeenCalledWith('roomA');
  });
  
  it('requestAction -> calls doAction and sends turnData if true', () => {
    gameplayServiceMock.doAction.mockReturnValue(true);
    const spySend = jest.spyOn(gateway, 'sendTurnData').mockImplementation(() => {});
    gateway.requestAction(clientSocket, { x: 2, y: 3 });
    expect(spySend).toHaveBeenCalled();
  });
  
  it('nextTurn -> calls beginTurn, emits nextTurn', () => {
    gameplayServiceMock.beginTurn.mockReturnValue('p2');
    roomStateServiceMock.getPlayer.mockReturnValue({
      name: 'Alice',
      score: 0,
      isOrganizer: false,
      isVirtual: false,
      isReady: false,
      isPlaying: false,
      isWinner: false,
      attributes: undefined,
    });
    roomStateServiceMock.getRoomInfo.mockReturnValue({
      timer: { set: jest.fn() },
    } as any);
    gateway.nextTurn('roomA');
    expect(gameplayServiceMock.beginTurn).toHaveBeenCalledWith('roomA');
    expect(mockServer.to).toHaveBeenCalledWith('roomA');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.nextTurn, 'Alice');
  });
  
  it('endTurn -> emits event to given player', () => {
    gateway.endTurn('p2');
    expect(mockServer.to).toHaveBeenCalledWith('p2');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.endTurn);
  });
  
  it('sendTurnData -> does nothing if room is missing', () => {
    roomStateServiceMock.getRoomInfo.mockReturnValue({
      isTurnDone: () => true,
      turnData: {},
    } as any);
    roomStateServiceMock.getPlayerAttributes.mockReturnValue({ movement: 0 } as any);
    gateway.sendTurnData('p1', 'roomA');
    expect(mockServer.to).not.toHaveBeenCalled();
  });
  
  it('movePlayer -> après le délai, si unhold() = false alors sendTurnData est appelé (couvre la ligne 32)', () => {
    const mockRoom = { timer: { hold: jest.fn(), unhold: jest.fn().mockReturnValue(false) } };
    roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoom as any);
    gameplayServiceMock.movePlayer.mockReturnValue([{ x: 10, y: 10 }]);
    roomStateServiceMock.getPlayer.mockReturnValue({ avatar: 42 } as any);
  
    const spySendTurnData = jest.spyOn(gateway, 'sendTurnData').mockImplementation(() => {});
  
    gateway.movePlayer(clientSocket, { x: 10, y: 10 });
  
    jest.advanceTimersByTime(150);
    expect(spySendTurnData).toHaveBeenCalledWith('client1', 'roomA');
  });
  
  it('nextTurn -> après ROUND_CHANGE_TIMER_SEC, on appelle beginTurn, sendTurnData et on set un second timer (couvre lignes 80-85)', () => {
    const mockTimer = {
      set: jest.fn((callback, timeMs) => {
        if (timeMs === ROUND_CHANGE_TIMER_SEC) {
          callback();
        }
      }),
    };
    const mockRoom = { timer: mockTimer };
    roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoom as any);
  
    gameplayServiceMock.beginTurn.mockReturnValue('p2');
    roomStateServiceMock.getPlayer.mockReturnValue({ name: 'Bob' } as any);
  
    const spySendTurnData = jest.spyOn(gateway, 'sendTurnData').mockImplementation(() => {});
  
    gateway.nextTurn('roomA');
  
    expect(mockServer.to).toHaveBeenCalledWith('roomA');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.beginTurn);
    expect(spySendTurnData).toHaveBeenCalledWith('p2', 'roomA');
  
    expect(mockTimer.set).toHaveBeenCalledWith(expect.any(Function), ROUND_TIMER_SEC);
  });
  
  it('sendTurnData -> émet sendTurnData si isTurnDone() = false (couvre la ligne 98)', () => {
    const mockRoom = {
      isTurnDone: jest.fn().mockReturnValue(false),
      turnData: { someData: 123 },
    };
    roomStateServiceMock.getRoomInfo.mockReturnValue(mockRoom as any);
    roomStateServiceMock.getPlayerAttributes.mockReturnValue({ movement: 2 } as any);
    gateway.sendTurnData('client1', 'roomA');
    expect(mockServer.to).toHaveBeenCalledWith('client1');
    expect(mockServer.emit).toHaveBeenCalledWith(SocketEvent.sendTurnData, { someData: 123 });
  });
it('should chain timers and eventually call nextTurn again', () => {
    roomStateServiceMock.getRoomInfo.mockReturnValue({
        timer: {
          set: jest.fn((callback, ms) => callback()),
        }as Partial<Timer> as Timer,
        isTurnDone: jest.fn().mockReturnValue(false),
        turnData: {},
      }as Partial<RoomInfo> as RoomInfo);
      
      // getPlayerAttributes => renvoie un objet avec .movement
      roomStateServiceMock.getPlayerAttributes.mockReturnValue({
        movement: 5,
      }as Partial<PlayerAttributes> as PlayerAttributes);
    const roomId = 'roomTest';

    // 1) On garde l’implémentation originale de nextTurn
    const originalNextTurn = gateway.nextTurn;

    // 2) On remplace nextTurn par un mock pour détecter quand elle est rappelée
    const mockNextTurn = jest.fn();
    gateway.nextTurn = mockNextTurn;

    // 3) Notre mockTimer va appeler immédiatement les callbacks
    const mockTimer = {
      set: jest.fn((callback, ms) => {
        // On exécute la callback tout de `suite`
        callback();
      }),
    };
    // On simule la réponse de beginTurn
    gameplayServiceMock.beginTurn.mockReturnValue('player1');
    roomStateServiceMock.getPlayerAttributes.mockReturnValue({ movement: 5 } as any);
    // On simule la réponse de getPlayer
    roomStateServiceMock.getPlayer.mockReturnValue({ name: 'Alice' } as any);

    // 4) On appelle la fonction originale, 
    //    ce qui va enclencher la logique de chainage de timers
    originalNextTurn.call(gateway, roomId);

    // 5) Vérifions que le 1er timer a été posé
    //    Puisqu’on exécute la callback immédiatement, 
    //    le 2ème timer doit lui aussi être posé
    // => Il y a donc deux appels successifs à mockTimer.set
    expect(mockTimer.set).toHaveBeenNthCalledWith(
      1,
      expect.any(Function),
      ROUND_CHANGE_TIMER_SEC
    );
    expect(mockTimer.set).toHaveBeenNthCalledWith(
      2,
      expect.any(Function),
      ROUND_TIMER_SEC
    );

    // 6) Le second timer (2ème callback) appelle `this.nextTurn(roomId)`.
    //    Or `this.nextTurn` a été remplacé par mockNextTurn
    // => on vérifie donc qu’il a bien été appelé
    expect(mockNextTurn).toHaveBeenCalledWith(roomId);

    // 7) On restaure la méthode originale
    gateway.nextTurn = originalNextTurn;
  });
});
