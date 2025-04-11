import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { DiceOption } from '@common/constants';
import { Log, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, of } from 'rxjs';
import { NotificationPopupComponent } from './notification-popup.component';

const playerMock: Player = {
    id: 'someId',
    name: 'Alice',
    avatar: 1,
    score: 0,
    roomId: '123',
    isOrganizer: false,
    isVirtual: false,
    isReady: false,
    isPlaying: false,
    isActive: false,
    isWinner: false,
    attributes: {
        attack: 0,
        defense: 0,
        speed: 0,
        health: 0,
        maxHealth: 0,
        movement: 0,
        action: 0,
        evade: 0,
        d4: DiceOption.NONE,
        d6: DiceOption.NONE,
    },
    inventory: [],
};

describe('NotificationPopupComponent', () => {
    let component: NotificationPopupComponent;
    let fixture: ComponentFixture<NotificationPopupComponent>;
    let notificationPopupService: NotificationPopupService;
    let errorLogSubject: BehaviorSubject<Log>;
    let routerSpy: jasmine.SpyObj<Router>;
    let socketSpy: jasmine.SpyObj<SocketClientService>;
    let playerServiceSpy: jasmine.SpyObj<PlayerService>;

    beforeEach(async () => {
        playerServiceSpy = jasmine.createSpyObj<PlayerService>('PlayerService', ['setPlayerList', 'setCurrentPlayer'], {
            getPlayer: playerMock,
        });
        routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);
        socketSpy = jasmine.createSpyObj<SocketClientService>('SocketClientService', ['on', 'joinRoom', 'off', 'emit', 'disconnect', 'connect']);
        errorLogSubject = new BehaviorSubject<Log>({ title: 'Test Error', errors: ['Test error message'] });
        const notificationPopupServiceMock = {
            errorLog$: errorLogSubject.asObservable(),
            isLockError$: of(false),
            clearError: jasmine.createSpy('clearError').and.callFake(() => {
                errorLogSubject.next({ title: '', errors: [] });
            }),
            showLockError: jasmine.createSpy('showLockError'),
            closePopup: jasmine.createSpy('closePopup'),
        };
        await TestBed.configureTestingModule({
            imports: [NotificationPopupComponent],
            providers: [
                { provide: NotificationPopupService, useValue: notificationPopupServiceMock },
                { provide: Router, useValue: routerSpy },
                { provide: SocketClientService, useValue: socketSpy },
                { provide: PlayerService, useValue: playerServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(NotificationPopupComponent);
        component = fixture.componentInstance;
        notificationPopupService = TestBed.inject(NotificationPopupService);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display error messages', () => {
        const errorLog: Log = { title: 'Test Error', errors: ['Test error message'] };
        component.errorLog = errorLog;
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['Test error message']);
    });

    it('should update error messages', () => {
        const initialErrorLog: Log = { title: 'Initial Error', errors: ['Initial error message'] };
        component.errorLog = initialErrorLog;
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['Initial error message']);

        const newErrorLog: Log = { title: 'New Error', errors: ['New error message'] };
        component.errorLog = newErrorLog;
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['New error message']);
    });

    it('should be visible when there is an error message', () => {
        component.errorLog = { title: 'Test Error', errors: ['Test error message'] };
        fixture.detectChanges();
        expect(component.isVisible).toBeTrue();
    });

    it('should call clearError when closePopup is called', () => {
        component.closePopup();
        expect(notificationPopupService.clearError).toHaveBeenCalled();
    });

    it('should hide the popup when clearError is called', () => {
        component.closePopup();
        fixture.detectChanges();
        expect(component.isVisible).toBeFalse();
    });

    it('should update visibility when error message changes', () => {
        errorLogSubject.next({ title: 'Initial Error', errors: ['Initial error message'] });
        fixture.detectChanges();
        expect(component.isVisible).toBeTrue();

        errorLogSubject.next({ title: '', errors: [] });
        fixture.detectChanges();
        expect(component.isVisible).toBeFalse();
    });

    it('should update error messages when error message changes', () => {
        errorLogSubject.next({ title: 'Initial Error', errors: ['Initial error message'] });
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['Initial error message']);

        errorLogSubject.next({ title: 'New Error', errors: ['New error message'] });
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['New error message']);
    });

    describe('retryToConnect', () => {
        it('should retry to connect', async () => {
            socketSpy.joinRoom.and.returnValue(Promise.resolve({ success: true, roomId: '123', error: '' }));
            component.isLockError = true;
            await component.retryToConnect();
            expect(socketSpy.joinRoom).toHaveBeenCalledWith('123');
        });

        it('should throw an error if there is no roomId', async () => {
            Object.defineProperty(playerServiceSpy, 'getPlayer', {
                get: () => ({ ...playerMock, roomId: '' }),
            });

            await expectAsync(component.retryToConnect()).toBeRejectedWithError('Error while reconnecting in creationForm');
        });

        it('should show lock error if response.success is false', async () => {
            socketSpy.joinRoom.and.returnValue(
                Promise.resolve({
                    success: false,
                    roomId: '123',
                    error: 'Test error',
                }),
            );
            await component.retryToConnect();
            expect(notificationPopupService.showLockError).toHaveBeenCalledWith({
                title: 'Échec de la reconnexion.',
                errors: [
                    `La reconnexion à la salle 123 a échoué car elle est toujours vérouillé. 
                        Veuillez réessayer ou quitter vers le menu.`,
                ],
            });
        });

        it('should call closePopup if response.success is true', async () => {
            socketSpy.joinRoom.and.returnValue(
                Promise.resolve({
                    success: true,
                    roomId: '123',
                    error: '',
                }),
            );
            spyOn(component, 'closePopup');
            await component.retryToConnect();
            expect(component.closePopup).toHaveBeenCalled();
        });

        it('should throw error when joinRoom throws', async () => {
            socketSpy.joinRoom.and.rejectWith(new Error('Network error'));
            await expectAsync(component.retryToConnect()).toBeRejectedWithError('Error while reconnecting in creationForm');
        });
    });

    describe('navigateToHome', () => {
        it('should emit leaveRoom event, navigate to home, and clear errors', () => {
            // We need to make socketSpy.emit return undefined to avoid any issues
            socketSpy.emit.and.returnValue(undefined);

            // Call the method
            component.navigateToHome();

            // Verify the expected behaviors
            expect(socketSpy.emit).toHaveBeenCalledWith(SocketEvent.leaveRoom, playerMock.roomId);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
            expect(notificationPopupService.clearError).toHaveBeenCalled();
        });
    });
});
