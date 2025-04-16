/* eslint-disable import/no-deprecated */
/* eslint-disable @typescript-eslint/member-ordering */
/* eslint-disable max-classes-per-file */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Input } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { GameInfoTileComponent } from '@app/components/game-info-tile/game-info-tile.component';
import { NotificationPopupComponent } from '@app/components/notification-popup/notification-popup.component';
import { CommunicationService } from '@app/services/communication/communication.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameMode } from '@common/enums';
import { GameInfo, JoinRoomResponse, Log, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { GameCreationPageComponent } from './game-creation-page.component';

const MAX_PLAYERS = 4;

class MockCommunicationService {
    getAllGames(): Observable<GameInfo[]> {
        return of([
            {
                _id: '1',
                name: 'Game 1',
                description: 'Desc 1',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            },
            {
                _id: '2',
                name: 'Game 2',
                description: 'Desc 2',
                gameMode: GameMode.CTF,
                modifDate: new Date(),
                visibility: true,
                size: 'MEDIUM',
                board: [],
            },
        ]);
    }
}

class MockSocketClientService {
    private listeners: Map<string, (...args: any[]) => void> = new Map();

    on(event: string, listener: (...args: any[]) => void): void {
        this.listeners.set(event, listener);
    }

    off(event: string): void {
        this.listeners.delete(event);
    }

    emit(event: string, ...args: any[]): void {
        if (event === SocketEvent.CreateRoom && args.length > 1 && typeof args[1] === 'function') {
            const callback = args[1];
            callback(MAX_PLAYERS);
        }
    }
}

class MockPlayerService {
    maxPlayers: number = 0;
    // eslint-disable-next-line no-unused-vars
    setCurrentPlayer(player: Player): void {
        // ne fait rien (lint)
    }
}

class MockNotificationPopupService {
    private errorLogSubject = new BehaviorSubject<Log>({ title: '', errors: [] });
    private isLockErrorSubject = new BehaviorSubject<boolean>(false);
    errorLog$: Observable<Log> = this.errorLogSubject.asObservable();
    isLockError$: Observable<boolean> = this.isLockErrorSubject.asObservable();

    showError(log: Log): void {
        this.errorLogSubject.next(log);
    }
    showLockError(log: Log): void {
        this.isLockErrorSubject.next(true);
        this.errorLogSubject.next(log);
    }
    clearError(): void {
        this.errorLogSubject.next({ title: '', errors: [] });
        this.isLockErrorSubject.next(false);
    }
    showEndGame(log: Log): void {
        this.errorLogSubject.next(log);
    }
    showTurnNotification(message: string): void {
        this.errorLogSubject.next({ title: 'Notification', errors: [message] });
    }
}

@Component({ selector: 'app-notification-popup', template: '', standalone: true })
class MockNotificationPopupComponent {}

@Component({ selector: 'app-game-info-tile', template: '', standalone: true })
class MockGameInfoTileComponent {
    @Input() game: GameInfo | undefined;
    @Input() isSelected: boolean = false;
}

describe('GameCreationPageComponent', () => {
    let component: GameCreationPageComponent;
    let fixture: ComponentFixture<GameCreationPageComponent>;
    let mockCommunicationService: CommunicationService;
    let mockSocketClientService: SocketClientService;
    let mockPlayerService: PlayerService;
    // let mockNotificationPopupService: NotificationPopupService;
    let router: Router;

    const mockGame: GameInfo = {
        _id: '1',
        name: 'Game 1',
        description: 'Desc 1',
        gameMode: GameMode.NORMAL,
        modifDate: new Date(),
        visibility: true,
        size: 'SMALL',
        board: [],
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            // eslint-disable-next-line import/no-deprecated
            imports: [GameCreationPageComponent, RouterTestingModule.withRoutes([])],
            providers: [
                { provide: CommunicationService, useClass: MockCommunicationService },
                { provide: SocketClientService, useClass: MockSocketClientService },
                { provide: PlayerService, useClass: MockPlayerService },
                { provide: NotificationPopupService, useClass: MockNotificationPopupService },
            ],
        })
            .overrideComponent(GameCreationPageComponent, {
                remove: { imports: [NotificationPopupComponent, GameInfoTileComponent] },
                add: { imports: [MockNotificationPopupComponent, MockGameInfoTileComponent] },
            })
            .compileComponents();

        fixture = TestBed.createComponent(GameCreationPageComponent);
        component = fixture.componentInstance;
        mockCommunicationService = TestBed.inject(CommunicationService);
        mockSocketClientService = TestBed.inject(SocketClientService);
        mockPlayerService = TestBed.inject(PlayerService);
        // mockNotificationPopupService = TestBed.inject(NotificationPopupService);
        router = TestBed.inject(Router);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should load games on init', () => {
        const getAllGamesSpy = spyOn(mockCommunicationService, 'getAllGames').and.callThrough();
        component.ngOnInit();
        expect(getAllGamesSpy).toHaveBeenCalledWith(true);
        expect(component.games.length).toBe(2);
        expect(component.games[0].name).toBe('Game 1');
    });

    it('should unsubscribe and remove listeners on destroy', () => {
        if (!(component as any).loadGamesSubscription) {
            component.ngOnInit(); // Ensure subscription exists
        }
        const loadGamesSubscription = (component as any).loadGamesSubscription;
        spyOn(loadGamesSubscription, 'unsubscribe');
        const offSpy = spyOn(mockSocketClientService, 'off');

        component.ngOnDestroy();

        expect(loadGamesSubscription.unsubscribe).toHaveBeenCalled();
        expect(offSpy).toHaveBeenCalledWith(SocketEvent.RoomJoined, jasmine.any(Function));
        expect(offSpy).toHaveBeenCalledWith(SocketEvent.UpdateCurrentPlayer, jasmine.any(Function));
    });

    it('onGameSelect should set selectedGame and call createGame', () => {
        spyOn<any>(component, 'createGame').and.callThrough();
        component.onGameSelect(mockGame);
        expect(component.selectedGame).toEqual(mockGame);
        expect((component as any).createGame).toHaveBeenCalledWith(mockGame);
    });

    it('createGame should emit CreateRoom event and set maxPlayers on callback', () => {
        const emitSpy = spyOn(mockSocketClientService, 'emit').and.callThrough();
        (component as any).createGame(mockGame);
        expect(emitSpy).toHaveBeenCalledWith(SocketEvent.CreateRoom, mockGame._id, jasmine.any(Function));
        expect((mockPlayerService as MockPlayerService).maxPlayers).toBe(MAX_PLAYERS);
    });

    it('roomUpdateListener should navigate to /creation-form on successful join', fakeAsync(() => {
        spyOn(router, 'navigate');
        spyOnProperty(router, 'url', 'get').and.returnValue('/game-creation');
        const mockResponse: JoinRoomResponse = { success: true, roomId: 'room123', error: '' };

        (component as any).roomUpdateListener(mockResponse);
        tick();

        expect(router.navigate).toHaveBeenCalledWith(['/creation-form']);
    }));

    it('roomUpdateListener should not navigate if join is unsuccessful', () => {
        spyOn(router, 'navigate');
        spyOnProperty(router, 'url', 'get').and.returnValue('/game-creation');
        const mockResponse: JoinRoomResponse = { success: false, roomId: 'room123', error: 'Locked' };
        (component as any).roomUpdateListener(mockResponse);
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('roomUpdateListener should not navigate if not on /game-creation page', () => {
        spyOn(router, 'navigate');
        spyOnProperty(router, 'url', 'get').and.returnValue('/some-other-page');
        const mockResponse: JoinRoomResponse = { success: true, roomId: 'room123', error: '' };
        (component as any).roomUpdateListener(mockResponse);
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('playerUpdateListener should update playerService', () => {
        const setCurrentPlayerSpy = spyOn(mockPlayerService, 'setCurrentPlayer');
        const mockPlayer: Player = {
            name: 'Test Player',
            score: 0,
            isOrganizer: false,
            isVirtual: false,
            isReady: false,
            isPlaying: false,
            isWinner: false,
            isActive: false,
            attributes: {} as any,
            inventory: [],
        };

        (component as any).playerUpdateListener(mockPlayer);

        expect(setCurrentPlayerSpy).toHaveBeenCalledWith(mockPlayer);
    });

    it('playerUpdateListener should not update playerService if player is undefined', () => {
        const setCurrentPlayerSpy = spyOn(mockPlayerService, 'setCurrentPlayer');
        (component as any).playerUpdateListener(undefined);
        expect(setCurrentPlayerSpy).not.toHaveBeenCalled();
    });

    it('setError should create a Log object', () => {
        const title = 'Test Title';
        const errorMsg = 'Test Error Message';
        const expectedLog: Log = { title, errors: [errorMsg] };
        expect((component as any).setError(title, errorMsg)).toEqual(expectedLog);
    });
});
