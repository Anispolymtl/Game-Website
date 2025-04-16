/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameLogEventType, TileType } from '@common/enums';
import { SocketEvent } from '@common/socket-events';
import { of } from 'rxjs';
import { GameLogManagerService } from './game-log-manager.service';

describe('GameLogManagerService', () => {
    let service: GameLogManagerService;
    let gameLogServiceSpy: jasmine.SpyObj<GameLogService>;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;
    let playerServiceSpy: jasmine.SpyObj<PlayerService>;

    const mockPlayers = [
        { id: '1', name: 'Player1', score: 0, isPlaying: true, isOrganizer: false },
        { id: '2', name: 'Player2', score: 0, isPlaying: false, isOrganizer: true },
        { id: '3', name: 'Player3', score: 0, isPlaying: false, isOrganizer: false },
    ];

    beforeEach(() => {
        const gameLogSpy = jasmine.createSpyObj('GameLogService', ['addLogEntry', 'setPlayerName', 'getPlayerName', 'createLog']);
        const socketSpy = jasmine.createSpyObj('SocketClientService', ['on']);
        const playerSpy = jasmine.createSpyObj('PlayerService', [], {
            getPlayerList: mockPlayers,
        });

        // Configure default behavior for the on method
        socketSpy.on.and.returnValue(of(null));

        TestBed.configureTestingModule({
            providers: [
                GameLogManagerService,
                { provide: GameLogService, useValue: gameLogSpy },
                { provide: SocketClientService, useValue: socketSpy },
                { provide: PlayerService, useValue: playerSpy },
            ],
        });

        service = TestBed.inject(GameLogManagerService);
        gameLogServiceSpy = TestBed.inject(GameLogService) as jasmine.SpyObj<GameLogService>;
        socketServiceSpy = TestBed.inject(SocketClientService) as jasmine.SpyObj<SocketClientService>;
        playerServiceSpy = TestBed.inject(PlayerService) as jasmine.SpyObj<PlayerService>;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should set current player name', () => {
        service.setCurrentPlayerName('TestPlayer');
        expect(gameLogServiceSpy.setPlayerName).toHaveBeenCalledWith('TestPlayer');
    });

    describe('Socket Listeners', () => {
        it('should register all required socket event listeners on initialization', () => {
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.ItemPickedUp, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.NextTurn, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.CombatStarted, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.EvadeAttempt, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.UpdateTileType, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.UpdateDebugMode, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.PlayerLeft, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.GameWinner, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.CombatInfo, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.CombatDone, jasmine.any(Function));
        });

        describe('ItemPickedUp event', () => {
            it('should create log entry when item is picked up', () => {
                const itemPickedUpCallback = getSocketCallback(SocketEvent.ItemPickedUp);

                itemPickedUpCallback({ player: 'Player1', itemType: '1', itemName: 'Sword' });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player1 a ramassé Sword',
                        eventType: GameLogEventType.ItemPickup,
                        playersInvolved: ['Player1'],
                        itemName: '1',
                    }),
                );
            });

            it('should handle missing item name', () => {
                const itemPickedUpCallback = getSocketCallback(SocketEvent.ItemPickedUp);

                itemPickedUpCallback({ player: 'Player1', itemType: '1', itemName: '' });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player1 a ramassé un item',
                        eventType: GameLogEventType.ItemPickup,
                    }),
                );
            });

            it('should not create log when itemType is "0"', () => {
                const itemPickedUpCallback = getSocketCallback(SocketEvent.ItemPickedUp);

                itemPickedUpCallback({ player: 'Player1', itemType: '0', itemName: 'Something' });

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });

        describe('NextTurn event', () => {
            it('should create log entry for next turn', () => {
                const nextTurnCallback = getSocketCallback(SocketEvent.NextTurn);

                nextTurnCallback('Player2');

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Début du tour de Player2',
                        eventType: GameLogEventType.TurnStart,
                        playersInvolved: ['Player2'],
                    }),
                );
            });

            it('should not create log when player name is empty', () => {
                const nextTurnCallback = getSocketCallback(SocketEvent.NextTurn);

                nextTurnCallback('');

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });

        describe('CombatStarted event', () => {
            it('should create log entry when combat starts', () => {
                const combatStartedCallback = getSocketCallback(SocketEvent.CombatStarted);

                combatStartedCallback({
                    attacker: { name: 'Player1', id: '1' },
                    defender: { name: 'Player2', id: '2' },
                });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Un combat a commencé entre Player1 et Player2!',
                        eventType: GameLogEventType.CombatStart,
                        author: 'Combat',
                        playersInvolved: ['Player1', 'Player2'],
                    }),
                );
            });

            it('should not create log when combat data is incomplete', () => {
                const combatStartedCallback = getSocketCallback(SocketEvent.CombatStarted);

                combatStartedCallback({ attacker: { name: 'Player1', id: '1' } });

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });

        describe('EvadeAttempt event', () => {
            it('should create log entry for successful evade', () => {
                const evadeAttemptCallback = getSocketCallback(SocketEvent.EvadeAttempt);

                evadeAttemptCallback({ player: 'Player1', success: true });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: "Player1 tente de s'évader et réussit!",
                        eventType: GameLogEventType.EscapeAttempt,
                        author: 'Combat',
                        playersInvolved: ['Player1'],
                    }),
                );
            });

            it('should create log entry for failed evade', () => {
                const evadeAttemptCallback = getSocketCallback(SocketEvent.EvadeAttempt);

                evadeAttemptCallback({ player: 'Player1', success: false });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: "Player1 tente de s'évader et échoue!",
                        eventType: GameLogEventType.EscapeAttempt,
                        author: 'Combat',
                        playersInvolved: ['Player1'],
                    }),
                );
            });

            it('should not create log when player data is missing', () => {
                const evadeAttemptCallback = getSocketCallback(SocketEvent.EvadeAttempt);

                evadeAttemptCallback({ success: true });

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });

        describe('UpdateTileType event', () => {
            it('should create log entry for opening a door', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);

                updateTileTypeCallback({ coords: { x: 1, y: 1 }, type: TileType.OPENED_DOOR });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Une porte a été ouverte par Player1',
                        eventType: GameLogEventType.DoorAction,
                        playersInvolved: ['Player1'],
                        actionDetail: 'opened',
                    }),
                );
            });

            it('should create log entry for closing a door', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);

                updateTileTypeCallback({ coords: { x: 1, y: 1 }, type: TileType.DOOR });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Une porte a été fermée par Player1',
                        eventType: GameLogEventType.DoorAction,
                        playersInvolved: ['Player1'],
                        actionDetail: 'closed',
                    }),
                );
            });

            it('should use "Un joueur" when no active player is found', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);
                Object.defineProperty(playerServiceSpy, 'getPlayerList', {
                    get: () => [
                        { id: '1', name: 'Player1', score: 0, isPlaying: false, isOrganizer: false },
                        { id: '2', name: 'Player2', score: 0, isPlaying: false, isOrganizer: true },
                    ],
                });

                updateTileTypeCallback({ coords: { x: 1, y: 1 }, type: TileType.DOOR });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Une porte a été fermée par Un joueur',
                        eventType: GameLogEventType.DoorAction,
                        playersInvolved: undefined,
                        actionDetail: 'closed',
                    }),
                );
            });

            it('should not create log for non-door tile types', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);

                updateTileTypeCallback({ coords: { x: 1, y: 1 }, type: TileType.WALL });

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
            it('should not create log when coords is missing', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);

                updateTileTypeCallback({ type: TileType.DOOR });

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });

            it('should not create log when type is missing', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);

                updateTileTypeCallback({ coords: { x: 1, y: 1 } });

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });

            it('should not create log when both coords and type are missing', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);

                updateTileTypeCallback({});

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });

            it('should not create log when data is null', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);

                updateTileTypeCallback(null);

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });

            it('should not create log when data is undefined', () => {
                const updateTileTypeCallback = getSocketCallback(SocketEvent.UpdateTileType);

                updateTileTypeCallback(undefined);

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });

        describe('UpdateDebugMode event', () => {
            it('should create log entry for enabling debug mode', () => {
                const updateDebugModeCallback = getSocketCallback(SocketEvent.UpdateDebugMode);

                updateDebugModeCallback(true);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player2 a activé le mode débogage',
                        eventType: GameLogEventType.DebugMode,
                        playersInvolved: ['Player2'],
                    }),
                );
            });

            it('should create log entry for disabling debug mode', () => {
                const updateDebugModeCallback = getSocketCallback(SocketEvent.UpdateDebugMode);

                updateDebugModeCallback(false);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player2 a désactivé le mode débogage',
                        eventType: GameLogEventType.DebugMode,
                        playersInvolved: ['Player2'],
                    }),
                );
            });

            it('should use "L\'organisateur" when no organizer is found', () => {
                const updateDebugModeCallback = getSocketCallback(SocketEvent.UpdateDebugMode);
                Object.defineProperty(playerServiceSpy, 'getPlayerList', {
                    get: () => [
                        { id: '1', name: 'Player1', score: 0, isPlaying: false, isOrganizer: false },
                        { id: '2', name: 'Player2', score: 0, isPlaying: false, isOrganizer: false },
                    ],
                });

                updateDebugModeCallback(true);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: "L'organisateur a activé le mode débogage",
                        eventType: GameLogEventType.DebugMode,
                        playersInvolved: [],
                    }),
                );
            });
        });

        describe('PlayerLeft event', () => {
            it('should create log entry when player leaves', () => {
                const playerLeftCallback = getSocketCallback(SocketEvent.PlayerLeft);

                playerLeftCallback({ name: 'Player3' });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player3 a abandonné la partie',
                        eventType: GameLogEventType.PlayerLeave,
                        playersInvolved: ['Player3'],
                    }),
                );
            });

            it('should not create log when player name is missing', () => {
                const playerLeftCallback = getSocketCallback(SocketEvent.PlayerLeft);

                playerLeftCallback({});

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });

        describe('endGameListener', () => {
            it('should not create log when gameWinner is undefined', () => {
                const endGameCallback = service['endGameListener'];

                gameLogServiceSpy.addLogEntry.calls.reset();

                endGameCallback(undefined);

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });

            it('should not create log when gameWinner is null', () => {
                const endGameCallback = service['endGameListener'];

                gameLogServiceSpy.addLogEntry.calls.reset();

                endGameCallback(undefined);

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });

            it('should log player game end when gameWinner has a name property', () => {
                const endGameCallback = service['endGameListener'];

                gameLogServiceSpy.addLogEntry.calls.reset();

                const playerWinner = { name: 'PlayerOne' };
                endGameCallback(playerWinner);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: jasmine.stringMatching(/Fin de partie\. PlayerOne remporte la victoire!.*/),
                        eventType: GameLogEventType.GameEnd,
                        playersInvolved: ['PlayerOne'],
                    }),
                );
            });

            it('should log team game end when gameWinner has a team property', () => {
                const endGameCallback = service['endGameListener'];

                gameLogServiceSpy.addLogEntry.calls.reset();

                const teamWinner = { team: 'Red' };
                endGameCallback(teamWinner);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: jasmine.stringMatching(/Fin de partie\. L'équipe Red remporte la victoire!.*/),
                        eventType: GameLogEventType.GameEnd,
                        playersInvolved: ['Red'],
                    }),
                );
            });

            it('should prioritize player name over team when both are present', () => {
                const endGameCallback = service['endGameListener'];

                gameLogServiceSpy.addLogEntry.calls.reset();

                const winner = { name: 'PlayerOne', team: 'Red' };
                endGameCallback(winner);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: jasmine.stringMatching(/Fin de partie\. PlayerOne remporte la victoire!.*/),
                        eventType: GameLogEventType.GameEnd,
                        playersInvolved: ['PlayerOne'],
                    }),
                );

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledTimes(1);
            });

            it('should not call addLogEntry when no name or team is present', () => {
                const endGameCallback = service['endGameListener'];

                gameLogServiceSpy.addLogEntry.calls.reset();

                endGameCallback({});

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });

        describe('logTeamGameEnd', () => {
            it('should create log entry for team victory', () => {
                const winningTeam = 'Red';
                service['logTeamGameEnd'](winningTeam);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: "Fin de partie. L'équipe Red remporte la victoire!",
                        eventType: GameLogEventType.GameEnd,
                        playersInvolved: ['Red'],
                    }),
                );
            });

            it('should create log entry for team victory with players list', () => {
                const winningTeam = 'Red';
                const playersList = 'Joueurs présents : Player1, Player2';
                service['logTeamGameEnd'](winningTeam, playersList);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: `Fin de partie. L'équipe Red remporte la victoire! ${playersList}`,
                        eventType: GameLogEventType.GameEnd,
                        playersInvolved: ['Red'],
                    }),
                );
            });

            it('should create log entries for different winning teams', () => {
                const teams = ['Red', 'Blue', 'Green'];

                teams.forEach((team) => {
                    gameLogServiceSpy.addLogEntry.calls.reset();
                    service['logTeamGameEnd'](team);

                    expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                        jasmine.objectContaining({
                            content: `Fin de partie. L'équipe ${team} remporte la victoire!`,
                            eventType: GameLogEventType.GameEnd,
                            playersInvolved: [team],
                        }),
                    );

                    expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledTimes(1);
                });
            });
        });

        describe('logPlayerGameEnd', () => {
            it('should create log entry for player victory', () => {
                const winner = 'Player1';
                service['logPlayerGameEnd'](winner);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: `Fin de partie. ${winner} remporte la victoire!`,
                        eventType: GameLogEventType.GameEnd,
                        playersInvolved: [winner],
                    }),
                );
            });

            it('should create log entry for player victory with players list', () => {
                const winner = 'Player1';
                const playersList = 'Joueurs présents : Player1, Player2';
                service['logPlayerGameEnd'](winner, playersList);

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: `Fin de partie. ${winner} remporte la victoire! ${playersList}`,
                        eventType: GameLogEventType.GameEnd,
                        playersInvolved: [winner],
                    }),
                );
            });
        });

        describe('CombatInfo event', () => {
            beforeEach(() => {
                gameLogServiceSpy.getPlayerName.and.returnValue('CurrentPlayer');
            });

            it('should format evade message correctly', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback('Player1 évite votre attaque');

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: "Player1 évite l'attaque lancée par CurrentPlayer",
                        eventType: GameLogEventType.PlayerAttack,
                        author: 'Combat',
                        playersInvolved: ['Player1', 'CurrentPlayer'],
                    }),
                );
            });

            it('should format successful attack against current player message correctly', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback('Player1 vous attaque et réussit');

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player1 réussit son attaque contre CurrentPlayer',
                        eventType: GameLogEventType.PlayerAttack,
                        author: 'Combat',
                        playersInvolved: ['Player1', 'CurrentPlayer'],
                    }),
                );
            });

            it('should format missed attack against current player message correctly', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback('Player1 vous attaque mais manque son coup');

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player1 attaque CurrentPlayer mais manque son coup',
                        eventType: GameLogEventType.PlayerAttack,
                        author: 'Combat',
                        playersInvolved: ['Player1', 'CurrentPlayer'],
                    }),
                );
            });

            it('should format successful attack by current player message correctly', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback('Votre attaque contre Player1 réussit');

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'CurrentPlayer frappe avec succès Player1',
                        eventType: GameLogEventType.PlayerAttack,
                        author: 'Combat',
                        playersInvolved: ['Player1', 'CurrentPlayer'],
                    }),
                );
            });

            it('should format win combat message correctly', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback('Vous remportez le combat');

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'CurrentPlayer remporte le combat!',
                        eventType: GameLogEventType.PlayerAttack,
                        author: 'Combat',
                        playersInvolved: ['CurrentPlayer'],
                    }),
                );
            });

            it('should format lose combat message correctly', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback('Vous avez perdu le combat');

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'CurrentPlayer a perdu le combat',
                        eventType: GameLogEventType.PlayerAttack,
                        author: 'Combat',
                        playersInvolved: ['CurrentPlayer'],
                    }),
                );
            });

            it('should not create log when message is empty string', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback('');

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });

            it('should not create log when message is null', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback(null);

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });

            it('should not create log when message is undefined', () => {
                const combatInfoCallback = getSocketCallback(SocketEvent.CombatInfo);

                combatInfoCallback(undefined);

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });

        describe('CombatDone event', () => {
            it('should create log entry for string format winner', () => {
                const combatDoneCallback = getSocketCallback(SocketEvent.CombatDone);

                combatDoneCallback('Player1 remporte le combat 1');

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player1 remporte le combat',
                        eventType: GameLogEventType.CombatEnd,
                        author: 'Combat',
                        playersInvolved: ['Player1'],
                    }),
                );
            });

            it('should create log entry for object format winner', () => {
                const combatDoneCallback = getSocketCallback(SocketEvent.CombatDone);

                combatDoneCallback({ winner: { name: 'Player1', id: '1' } });

                expect(gameLogServiceSpy.addLogEntry).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        content: 'Player1 remporte le combat!',
                        eventType: GameLogEventType.CombatEnd,
                        author: 'Combat',
                        playersInvolved: ['Player1'],
                    }),
                );
            });

            it('should not create log when winner information is missing', () => {
                const combatDoneCallback = getSocketCallback(SocketEvent.CombatDone);

                combatDoneCallback({});
                gameLogServiceSpy.addLogEntry.calls.reset();

                combatDoneCallback('No winner here');

                expect(gameLogServiceSpy.addLogEntry).not.toHaveBeenCalled();
            });
        });
    });

    const getSocketCallback = (event: SocketEvent): ((...args: unknown[]) => void) => {
        const callArgs = socketServiceSpy.on.calls.allArgs();
        const eventCall = callArgs.find((args) => args[0] === event);
        return eventCall ? eventCall[1] : () => undefined;
    };
});
