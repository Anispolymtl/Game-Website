import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { AccessCodePopupComponent } from './access-code-popup.component';
describe('AccessCodePopupComponent', () => {
    let component: AccessCodePopupComponent;
    let fixture: ComponentFixture<AccessCodePopupComponent>;
    let mockSocketClientService: jasmine.SpyObj<SocketClientService>;
    let mockPlayerService: jasmine.SpyObj<PlayerService>;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on', 'off', 'joinRoom']);
        mockPlayerService = jasmine.createSpyObj('PlayerService', ['setPlayerList', 'setCurrentPlayer']);
        mockRouter = jasmine.createSpyObj('Router', ['navigate'], {
            url: '/home',
        });
        await TestBed.configureTestingModule({
            imports: [AccessCodePopupComponent],
            providers: [
                { provide: PlayerService, useValue: mockPlayerService },
                { provide: SocketClientService, useValue: mockSocketClientService },
                { provide: Router, useValue: mockRouter },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(AccessCodePopupComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with default values', () => {
        expect(component.accessCode).toBe('');
        expect(component.errorMessage).toBe('');
        expect(component.hasJoined).toBeFalse();
    });

    it('should setup socket event listeners on construction', () => {
        expect(mockSocketClientService.on).toHaveBeenCalledWith(SocketEvent.roomJoined, jasmine.any(Function));
        expect(mockSocketClientService.on).toHaveBeenCalledWith(SocketEvent.updateCurrentPlayer, jasmine.any(Function));
    });

    describe('joinGame', () => {
        it('should join game with valid access code', async () => {
            const mockAccessCode = '1234';

            component.accessCode = mockAccessCode;
            await component.joinGame();

            expect(mockSocketClientService.joinRoom).toHaveBeenCalledWith(mockAccessCode);
        });

        it('should handle error when access code is invalid format', async () => {
            component.accessCode = '123';
            await component.joinGame();

            expect(mockSocketClientService.joinRoom).not.toHaveBeenCalled();
            expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");
        });

        it('should handle error when access code contains non-numeric characters', async () => {
            component.accessCode = '123A';
            await component.joinGame();

            expect(mockSocketClientService.joinRoom).not.toHaveBeenCalled();
            expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");
        });

        it('should handle error response from joinRoom', async () => {
            mockSocketClientService.joinRoom.and.returnValue(Promise.resolve({ success: false, roomId: '', error: 'Room not found' }));

            component.accessCode = '1234';
            await component.joinGame();

            expect(mockSocketClientService.joinRoom).toHaveBeenCalledWith('1234');
            expect(component.errorMessage).toBe('Room not found');
        });

        it('should handle exception thrown by joinRoom', async () => {
            mockSocketClientService.joinRoom.and.throwError('Network error');

            component.accessCode = '1234';
            await component.joinGame();

            expect(mockSocketClientService.joinRoom).toHaveBeenCalledWith('1234');
            expect(component.errorMessage).toBe('Network error');
        });

        it('should handle non-Error exception thrown by joinRoom', async () => {
            mockSocketClientService.joinRoom.and.callFake(async () => Promise.reject('Generic error'));

            component.accessCode = '1234';
            await component.joinGame();

            expect(mockSocketClientService.joinRoom).toHaveBeenCalledWith('1234');
            expect(component.errorMessage).toBe('Generic error');
        });
    });

    describe('isAccessCodeValid', () => {
        it('should return true for valid access code', () => {
            expect(component.isAccessCodeValid('1234')).toBeTrue();
            expect(component.errorMessage).toBe('');
        });

        it('should return false for access code with incorrect length', () => {
            expect(component.isAccessCodeValid('123')).toBeFalse();
            expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");

            component.errorMessage = '';
            expect(component.isAccessCodeValid('12345')).toBeFalse();
            expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");
        });

        it('should return false for access code with non-numeric characters', () => {
            expect(component.isAccessCodeValid('123A')).toBeFalse();
            expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");
        });
    });

    describe('closePopup', () => {
        it('should emit cancelled event', () => {
            spyOn(component.cancelled, 'emit');
            component.closePopup();
            expect(component.cancelled.emit).toHaveBeenCalledWith({ isCanceled: true });
        });
    });

    describe('ngOnDestroy', () => {
        it('should remove socket event listeners', () => {
            component.ngOnDestroy();
            expect(mockSocketClientService.off).toHaveBeenCalledWith(SocketEvent.roomJoined, jasmine.any(Function));
            expect(mockSocketClientService.off).toHaveBeenCalledWith(SocketEvent.updateCurrentPlayer, jasmine.any(Function));
        });
    });

    describe('roomJoinedListener', () => {
        it('should navigate to /creation-form if response is successful and on /home', () => {
            const response: JoinRoomResponse = { success: true, roomId: '1234', error: '' };

            // @ts-ignore to access private function
            component['roomJoinedListener'](response);

            expect(mockRouter.navigate).toHaveBeenCalledWith(['/creation-form']);
        });

        it('should not navigate if response is unsuccessful', () => {
            const response: JoinRoomResponse = { success: false, roomId: '', error: '' };

            component['roomJoinedListener'](response);

            expect(mockRouter.navigate).not.toHaveBeenCalled();
        });

        it('should not navigate if not on /home', () => {
            Object.defineProperty(mockRouter, 'url', { get: () => '/other-page' });
            const response: JoinRoomResponse = { success: true, roomId: '1234', error: '' };

            component['roomJoinedListener'](response);

            expect(mockRouter.navigate).not.toHaveBeenCalled();
        });

        it('should do nothing if response is undefined', () => {
            component['roomJoinedListener'](undefined);

            expect(mockRouter.navigate).not.toHaveBeenCalled();
        });
    });

    describe('playerUpdateListener', () => {
        it('should update the current player if player is provided', () => {
            const player: Player = { id: '1', name: 'John Doe' } as Partial<Player> as Player;

            // @ts-ignore to access private function
            component['playerUpdateListener'](player);

            expect(mockPlayerService.setCurrentPlayer).toHaveBeenCalledWith(player);
        });

        it('should do nothing if player is undefined', () => {
            // @ts-ignore to access private function
            component['playerUpdateListener'](undefined);

            expect(mockPlayerService.setCurrentPlayer).not.toHaveBeenCalled();
        });
    });
});
