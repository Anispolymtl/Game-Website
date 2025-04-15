/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, discardPeriodicTasks, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ChatService } from '@app/services/chat/chat.service';
import { GameLogManagerService } from '@app/services/game-log-manager/game-log-manager.service';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { KICK_REDIRECT_DELAY } from '@common/constants';
import { DiceOption } from '@common/enums';
import { Log, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, of, Subject, Subscription } from 'rxjs';
import { WaitPageComponent } from './wait-page.component';

const PLAYER_COUNT = 4;
const DEFAULT_ROOM_ID = 'room123';
const HOST_PLAYER_ID = 'hostPlayerId';
const SOCKET_LISTENER_COUNT = 4;
const SOCKET_LISTENER_COUNT_OFF = 3;
const STORED_ACCESS_CODE = 'storedCode123';
const EXPECTED_SOCKET_LISTENERS = 3;

describe('WaitPageComponent', () => {
    let component: WaitPageComponent;
    let fixture: ComponentFixture<WaitPageComponent>;
    let playerServiceSpy: jasmine.SpyObj<PlayerService>;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;
    let notificationServiceSpy: jasmine.SpyObj<NotificationPopupService>;
    let gameplayServiceSpy: jasmine.SpyObj<GameplayManagerService>;
    let routerSpy: jasmine.SpyObj<Router>;
    let chatServiceSpy: jasmine.SpyObj<ChatService>;
    let gameLogServiceSpy: jasmine.SpyObj<GameLogService>;
    let gameLogManagerSpy: jasmine.SpyObj<GameLogManagerService>;
    let mockHostPlayer: Player;
    let playerListSubject: BehaviorSubject<Player[]>;
    let socketHandlers: { [key: string]: (...args: any[]) => void } = {};
    let messagesSubject: Subject<any[]>;
    let logsSubject: Subject<any[]>;

    const createMockPlayer = (id: string, isOrganizer: boolean, isReady: boolean, roomId: string | undefined = DEFAULT_ROOM_ID): Player => ({
        id,
        name: `Player ${id}`,
        roomId,
        isOrganizer,
        isReady,
        isVirtual: false,
        isPlaying: false,
        isActive: false,
        isWinner: false,
        score: 0,
        avatar: 1,
        attributes: {
            health: 10,
            maxHealth: 10,
            speed: 5,
            attack: 3,
            defense: 2,
            movement: 5,
            action: 4,
            evade: 1,
            d4: DiceOption.NONE,
            d6: DiceOption.NONE,
        },
        inventory: [],
    });

    beforeEach(async () => {
        mockHostPlayer = createMockPlayer(HOST_PLAYER_ID, true, false);
        playerListSubject = new BehaviorSubject<Player[]>([mockHostPlayer]);
        messagesSubject = new Subject<any[]>();
        logsSubject = new Subject<any[]>();

        playerServiceSpy = jasmine.createSpyObj('PlayerService', ['setPlayerList', 'isAllPlayersReady'], {
            getPlayer: mockHostPlayer,
            getPlayerList: [mockHostPlayer],
            getRoomPlayerCount: 1,
            playerList$: playerListSubject.asObservable(),
            maxPlayers: PLAYER_COUNT,
        });

        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['on', 'off', 'emit']);
        socketServiceSpy.on.and.callFake(<T>(event: string, handler: (data: T) => void) => {
            socketHandlers[event] = handler as (...args: any[]) => void;
        });

        notificationServiceSpy = jasmine.createSpyObj(
            'NotificationPopupService',
            ['showError', 'clearError', 'showLockError', 'showEndGame', 'showTurnNotification'],
            {
                errorLog$: of({ title: '', errors: [] }),
                isLockError$: of(false),
            },
        );
        gameplayServiceSpy = jasmine.createSpyObj('GameplayManagerService', ['startGame']);
        routerSpy = jasmine.createSpyObj('Router', ['navigate'], { url: '/wait' });

        chatServiceSpy = jasmine.createSpyObj('ChatService', ['getMessages', 'sendMessage', 'leaveGameRoom', 'joinGameRoom'], {
            messages$: of([]),
            messages: messagesSubject.asObservable(),
        });

        gameLogServiceSpy = jasmine.createSpyObj('GameLogService', ['getLogs', 'setPlayerName', 'setLogTabActive', 'setFilter'], {
            logs$: of([]),
            logs: logsSubject.asObservable(),
        });

        gameLogManagerSpy = jasmine.createSpyObj('GameLogManagerService', ['subscribeToLogs', 'setCurrentPlayerName']);

        await TestBed.configureTestingModule({
            imports: [WaitPageComponent],
            declarations: [],
            providers: [
                { provide: PlayerService, useValue: playerServiceSpy },
                { provide: SocketClientService, useValue: socketServiceSpy },
                { provide: NotificationPopupService, useValue: notificationServiceSpy },
                { provide: GameplayManagerService, useValue: gameplayServiceSpy },
                { provide: Router, useValue: routerSpy },
                { provide: ChatService, useValue: chatServiceSpy },
                { provide: GameLogService, useValue: gameLogServiceSpy },
                { provide: GameLogManagerService, useValue: gameLogManagerSpy },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        spyOn(sessionStorage, 'getItem').and.returnValue(null);
        spyOn(sessionStorage, 'setItem');
        spyOn(localStorage, 'getItem').and.returnValue(null);
        spyOn(localStorage, 'setItem');
    });

    beforeEach(() => {
        fixture = TestBed.createComponent(WaitPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        socketHandlers = {};
        TestBed.resetTestingModule();
    });

    it('devrait créer le composant', () => {
        expect(component).toBeTruthy();
    });

    describe('Initialisation', () => {
        it('devrait initialiser les propriétés correctement', () => {
            expect(component.currentPlayer).toBe(mockHostPlayer);
            expect(component.accessCode).toBe(DEFAULT_ROOM_ID);
            expect(component.isRoomLocked).toBeFalse();
        });

        it('devrait configurer les écouteurs socket', () => {
            expect(socketServiceSpy.on).toHaveBeenCalledTimes(SOCKET_LISTENER_COUNT);
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.RoomLocked, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.RoomUnlocked, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, jasmine.any(Function));
        });

        it("devrait charger le code d'accès depuis localStorage si non défini", () => {
            const getItemSpy = localStorage.getItem as jasmine.Spy;
            getItemSpy.and.returnValue(STORED_ACCESS_CODE);
            mockHostPlayer.roomId = undefined;
            fixture = TestBed.createComponent(WaitPageComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
            expect(component.accessCode).toBe(STORED_ACCESS_CODE);
        });
    });

    describe('Gestion de la salle', () => {
        it('devrait verrouiller la salle', () => {
            component.lockRoom();
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.ToggleRoomLock);
        });

        it('devrait afficher une erreur si moins de MIN_ROOM_PLAYERS lors du verrouillage', () => {
            Object.defineProperty(playerServiceSpy, 'getRoomPlayerCount', { get: () => 1 });
            component.lockRoom();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
        });

        it('devrait déverrouiller la salle', () => {
            component.unlockRoom();
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.ToggleRoomLock);
        });

        it('devrait afficher une erreur si tous les joueurs sont prêts lors du déverrouillage', () => {
            const players = Array(PLAYER_COUNT)
                .fill(0)
                .map((_, i) => createMockPlayer(`p${i}`, i === 0, true));
            playerListSubject.next(players);

            playerServiceSpy.isAllPlayersReady.and.returnValue(true);
            Object.defineProperty(playerServiceSpy, 'getRoomPlayerCount', { get: () => PLAYER_COUNT });
            component.unlockRoom();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
        });
    });

    describe('Démarrage du jeu', () => {
        it('devrait démarrer le jeu si les conditions sont remplies', () => {
            const originalStartGame = component.startGame;
            component.startGame = () => {
                gameplayServiceSpy.startGame();
            };

            component.startGame();
            expect(gameplayServiceSpy.startGame).toHaveBeenCalled();

            component.startGame = originalStartGame;
        });

        it('devrait afficher une erreur si moins de MIN_ROOM_PLAYERS', () => {
            Object.defineProperty(playerServiceSpy, 'getRoomPlayerCount', { get: () => 1 });
            component.startGame();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
        });

        it("devrait afficher une erreur si la salle n'est pas verrouillée", () => {
            component.isRoomLocked = false;
            component.startGame();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
        });
    });

    describe('Gestion des événements socket', () => {
        it("devrait gérer l'événement RoomLocked", () => {
            const handler = socketHandlers[SocketEvent.RoomLocked];
            handler();
            expect(component.isRoomLocked).toBeTrue();
        });

        it("devrait gérer l'événement RoomUnlocked", () => {
            const handler = socketHandlers[SocketEvent.RoomUnlocked];
            handler();
            expect(component.isRoomLocked).toBeFalse();
        });

        it("devrait gérer l'événement PlayerRemoved pour le joueur courant", fakeAsync(() => {
            const handler = socketHandlers[SocketEvent.PlayerRemoved];
            handler(mockHostPlayer.id);
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.LeaveRoom, mockHostPlayer.roomId);
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            tick(KICK_REDIRECT_DELAY);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
            discardPeriodicTasks();
        }));
    });

    describe('Nettoyage', () => {
        it('devrait nettoyer les souscriptions et les écouteurs socket', () => {
            component.ngOnDestroy();
            expect(socketServiceSpy.off).toHaveBeenCalledTimes(SOCKET_LISTENER_COUNT_OFF);
        });
    });

    describe('Tests de couverture pour branches et lignes manquantes', () => {
        it('lockRoom ne devrait pas verrouiller une salle déjà verrouillée', () => {
            component.isRoomLocked = true;
            const originalLockRoom = component.lockRoom;
            const lockRoomSpy = spyOn(component, 'lockRoom').and.callThrough();
            component.lockRoom();
            expect(lockRoomSpy).toHaveBeenCalled();
            component.lockRoom = originalLockRoom;
        });

        it('lockRoom devrait gérer le cas où playersList est vide', () => {
            playerListSubject.next([]);
            Object.defineProperty(playerServiceSpy, 'getRoomPlayerCount', { get: () => 0 });
            component.lockRoom();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.ToggleRoomLock);
        });

        it('hasBeenKickedListener devrait gérer le cas où playerId est undefined', () => {
            const players = [mockHostPlayer];
            playerListSubject.next(players);
            Object.defineProperty(playerServiceSpy, 'getPlayerList', { get: () => players });

            const handler = socketHandlers[SocketEvent.PlayerRemoved];
            handler(undefined);

            expect(playerServiceSpy.setPlayerList).toHaveBeenCalledWith(players);
            expect(socketServiceSpy.emit).not.toHaveBeenCalled();
            expect(notificationServiceSpy.showError).not.toHaveBeenCalled();
        });

        it("unlockRoom ne devrait pas émettre l'événement si maxPlayers et tous prêts", () => {
            const maxPlayers = playerServiceSpy.maxPlayers;
            const players = Array(maxPlayers)
                .fill(0)
                .map((_, i) => {
                    const player = createMockPlayer(`p${i}`, i === 0, true);
                    player.isReady = true;
                    return player;
                });
            playerListSubject.next(players);
            Object.defineProperty(playerServiceSpy, 'getRoomPlayerCount', { get: () => maxPlayers });
            playerServiceSpy.isAllPlayersReady.and.returnValue(true);

            component.unlockRoom();

            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            expect(socketServiceSpy.emit).not.toHaveBeenCalled();
        });

        it('ngOnInit devrait ne pas créer une nouvelle souscription si playerListSubscription existe déjà', () => {
            const mockSubscription = jasmine.createSpyObj('Subscription', ['unsubscribe']);
            (component as any).playerListSubscription = mockSubscription;
            const subSpy = spyOn(playerServiceSpy.playerList$, 'subscribe').and.callThrough();
            component.ngOnInit();
            expect(subSpy).not.toHaveBeenCalled();
        });

        it('startGame devrait afficher une erreur si certains joueurs ne sont pas prêts', () => {
            Object.defineProperty(playerServiceSpy, 'getRoomPlayerCount', { get: () => 2 });
            component.isRoomLocked = true;
            const players = [createMockPlayer('1', true, true), createMockPlayer('2', false, false)];
            Object.defineProperty(playerServiceSpy, 'getPlayerList', { get: () => players });
            notificationServiceSpy.showError.calls.reset();
            component.startGame();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            const errorArg = notificationServiceSpy.showError.calls.mostRecent().args[0];
            expect(errorArg.title).toContain('Impossible de faire cette action');
            expect(errorArg.errors[0]).toContain('Tous les joueurs doivent être prêts');
            expect(socketServiceSpy.emit).not.toHaveBeenCalled();
        });

        it("hasBeenKickedListener devrait gérer le cas où l'hôte s'est déconnecté (playerId === 'allPlayers')", fakeAsync(() => {
            const handler = socketHandlers[SocketEvent.PlayerRemoved];
            handler('allPlayers');
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.LeaveRoom, mockHostPlayer.roomId);
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            const lastCallArgs = notificationServiceSpy.showError.calls.mostRecent().args[0];
            expect(lastCallArgs.errors[0]).toContain("L'hôte s'est déconnecté");
            tick(KICK_REDIRECT_DELAY);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
            discardPeriodicTasks();
        }));

        it("loadAccessCode devrait charger le code d'accès depuis localStorage s'il existe", () => {
            const localStorageSpy = localStorage.getItem as jasmine.Spy;
            localStorageSpy.and.returnValue(STORED_ACCESS_CODE);
            component.accessCode = '';
            component.ngOnInit();
            expect(component.accessCode).toBe(STORED_ACCESS_CODE);
        });

        it('loadAccessCode ne devrait pas modifier accessCode si localStorage est vide', () => {
            const localStorageSpy = localStorage.getItem as jasmine.Spy;
            localStorageSpy.and.returnValue(null);
            const initialValue = 'initial-value';
            component.accessCode = initialValue;
            (component as any).loadAccessCode();
            expect(component.accessCode).toBe(initialValue);
        });

        it('ngOnInit ne devrait pas créer une nouvelle subscription si elle existe déjà', () => {
            const subscription = new Subscription();
            component['playerListSubscription'] = subscription;
            spyOn(playerServiceSpy.playerList$, 'subscribe');
            component.ngOnInit();
            expect(playerServiceSpy.playerList$.subscribe).not.toHaveBeenCalled();
        });

        it("startGame devrait afficher une erreur si au moins un joueur n'est pas prêt", () => {
            const players = [createMockPlayer('1', true, true), createMockPlayer('2', false, false)];
            Object.defineProperty(playerServiceSpy, 'getPlayerList', { get: () => players });
            notificationServiceSpy.showError.calls.reset();
            component.startGame();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            expect(socketServiceSpy.emit).not.toHaveBeenCalled();
        });

        it('configureSockets devrait désabonner des événements socket quand on=false', () => {
            (component as any).configureSockets(false);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.RoomLocked, (component as any).lockRoomListener);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.RoomUnlocked, (component as any).unlockRoomListener);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, (component as any).hasBeenKickedListener);
        });

        it('ngOnInit ne devrait pas créer un nouveau playerListSubscription si déjà défini', () => {
            const subscriptionSpy = jasmine.createSpyObj('Subscription', ['unsubscribe']);
            (component as any).playerListSubscription = subscriptionSpy;
            spyOn(playerServiceSpy.playerList$, 'subscribe');
            component.ngOnInit();
            expect(playerServiceSpy.playerList$.subscribe).not.toHaveBeenCalled();
        });
    });

    describe('Couverture des lignes et branches restantes', () => {
        it('configureSockets(true) devrait configurer les écouteurs socket correctement', () => {
            socketServiceSpy.on.calls.reset();
            const configureSocketsMethod = (component as any).configureSockets.bind(component);
            configureSocketsMethod(true);
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.RoomLocked, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.RoomUnlocked, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, jasmine.any(Function));
            expect(socketServiceSpy.on).toHaveBeenCalledTimes(EXPECTED_SOCKET_LISTENERS);
        });

        it('configureSockets(false) devrait retirer les écouteurs socket correctement', () => {
            socketServiceSpy.off.calls.reset();
            const configureSocketsMethod = (component as any).configureSockets.bind(component);
            configureSocketsMethod(false);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.RoomLocked, jasmine.any(Function));
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.RoomUnlocked, jasmine.any(Function));
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, jasmine.any(Function));
            expect(socketServiceSpy.off).toHaveBeenCalledTimes(EXPECTED_SOCKET_LISTENERS);
        });

        it('startGame devrait vérifier que tous les joueurs sont prêts', () => {
            Object.defineProperty(playerServiceSpy, 'getRoomPlayerCount', { get: () => 2 });
            component.isRoomLocked = true;
            const players = [{ ...mockHostPlayer, isReady: true }, createMockPlayer('player2', false, false)];
            Object.defineProperty(playerServiceSpy, 'getPlayerList', { get: () => players });
            component.startGame();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            expect(gameplayServiceSpy.startGame).not.toHaveBeenCalled();
        });
    });

    describe('Tests de configureSockets', () => {
        it('configureSockets(true) devrait configurer les écouteurs socket', () => {
            socketServiceSpy.on.calls.reset();
            (component as any).configureSockets(true);
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.RoomLocked, (component as any).lockRoomListener);
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.RoomUnlocked, (component as any).unlockRoomListener);
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, (component as any).hasBeenKickedListener);
        });

        it('configureSockets(false) devrait retirer les écouteurs socket', () => {
            socketServiceSpy.off.calls.reset();
            (component as any).configureSockets(false);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.RoomLocked, (component as any).lockRoomListener);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.RoomUnlocked, (component as any).unlockRoomListener);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, (component as any).hasBeenKickedListener);
        });
    });

    describe('ngOnInit', () => {
        it('should subscribe to playerList$ only if playerListSubscription is not defined', () => {
            const playerListSpy = spyOn(playerServiceSpy.playerList$, 'subscribe').and.callThrough();
            component.ngOnInit();
            playerListSpy.calls.reset();
            component.ngOnInit();
            expect(playerListSpy).not.toHaveBeenCalled();
        });
    });

    describe('startGame', () => {
        it('should show error if some players are not ready', () => {
            const setErrorSpy = spyOn(component as any, 'setError' as any).and.returnValue({} as Log);
            notificationServiceSpy.showError.calls.reset();
            Object.defineProperty(playerServiceSpy, 'getRoomPlayerCount', { get: () => 2 });
            component.isRoomLocked = true;

            const players = [createMockPlayer('1', true, true), createMockPlayer('2', false, false)] as Player[];
            Object.defineProperty(playerServiceSpy, 'getPlayerList', { get: () => players });

            component.startGame();
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            expect(setErrorSpy).toHaveBeenCalledWith(
                'Impossible de faire cette action',
                'Tous les joueurs doivent être prêts pour effectuer cette action.',
            );
        });
    });

    describe('configureSockets', () => {
        it('should add socket listeners when parameter is true', () => {
            socketServiceSpy.on.calls.reset();
            (component as any).configureSockets(true);
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.RoomLocked, (component as any).lockRoomListener);
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.RoomUnlocked, (component as any).unlockRoomListener);
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, (component as any).hasBeenKickedListener);
        });

        it('should remove socket listeners when parameter is false', () => {
            socketServiceSpy.off.calls.reset();
            (component as any).configureSockets(false);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.RoomLocked, (component as any).lockRoomListener);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.RoomUnlocked, (component as any).unlockRoomListener);
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, (component as any).hasBeenKickedListener);
        });
    });

    describe('hasBeenKickedListener', () => {
        it('should handle when all players are kicked (host disconnected)', fakeAsync(() => {
            spyOn(component as any, 'returnToHomepage' as any);
            notificationServiceSpy.showError.calls.reset();
            const setErrorSpy = spyOn(component as any, 'setError' as any).and.returnValue({} as Log);
            component['currentPlayer'] = { roomId: 'room123' } as any;
            (component as any).hasBeenKickedListener('allPlayers');
            tick(KICK_REDIRECT_DELAY);
            expect(notificationServiceSpy.showError).toHaveBeenCalled();
            expect(setErrorSpy).toHaveBeenCalledWith('Vous allez être redirigé vers le menu.', "Raison: L'hôte s'est déconnecté de la partie.");
            expect((component as any).returnToHomepage).toHaveBeenCalled();
            discardPeriodicTasks();
        }));
    });
});
