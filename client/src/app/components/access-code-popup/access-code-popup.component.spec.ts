// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { Router } from '@angular/router';
// import { PlayerService } from '@app/services/player/player.service';
// import { SocketClientService } from '@app/services/socket-client/socket-client.service';
// import { Player } from '@common/interfaces';
// import { SocketEvent } from '@common/socket-events';
// import { AccessCodePopupComponent } from './access-code-popup.component';
// describe('AccessCodePopupComponent', () => {
//     let component: AccessCodePopupComponent;
//     let fixture: ComponentFixture<AccessCodePopupComponent>;
//     let mockSocketClientService: jasmine.SpyObj<SocketClientService>;
//     let mockPlayerService: jasmine.SpyObj<PlayerService>;
//     let mockRouter: jasmine.SpyObj<Router>;
//     const mockPlayerList: Player[] = [];

//     beforeEach(async () => {
//         mockSocketClientService = jasmine.createSpyObj('SocketClientService', ['on', 'off', 'joinRoom']);
//         mockPlayerService = jasmine.createSpyObj('PlayerService', ['setPlayerList', 'setCurrentPlayer']);
//         mockRouter = jasmine.createSpyObj('Router', ['navigate'], {
//             url: '/home',
//         });
//         await TestBed.configureTestingModule({
//             imports: [AccessCodePopupComponent],
//             providers: [
//                 { provide: PlayerService, useValue: mockPlayerService },
//                 { provide: SocketClientService, useValue: mockSocketClientService },
//                 { provide: Router, useValue: mockRouter },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(AccessCodePopupComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should initialize with default values', () => {
//         expect(component.accessCode).toBe('');
//         expect(component.errorMessage).toBe('');
//         expect(component.hasJoined).toBeFalse();
//     });

//     it('should setup socket event listeners on construction', () => {
//         expect(mockSocketClientService.on).toHaveBeenCalledWith(SocketEvent.roomUpdated, jasmine.any(Function));
//         expect(mockSocketClientService.on).toHaveBeenCalledWith(SocketEvent.updateCurrentPlayer, jasmine.any(Function));
//     });

//     describe('joinGame', () => {
//         it('should join game with valid access code', async () => {
//             const mockAccessCode = '1234';

//             component.accessCode = mockAccessCode;
//             await component.joinGame();

//             expect(mockSocketClientService.joinRoom).toHaveBeenCalledWith(mockAccessCode);
//         });

//         it('should handle error when access code is invalid format', async () => {
//             component.accessCode = '123';
//             await component.joinGame();

//             expect(mockSocketClientService.joinRoom).not.toHaveBeenCalled();
//             expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");
//         });

//         it('should handle error when access code contains non-numeric characters', async () => {
//             component.accessCode = '123A';
//             await component.joinGame();

//             expect(mockSocketClientService.joinRoom).not.toHaveBeenCalled();
//             expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");
//         });

//         it('should handle error response from joinRoom', async () => {
//             mockSocketClientService.joinRoom.and.returnValue(Promise.resolve({ success: false, roomCode: '', error: 'Room not found' }));

//             component.accessCode = '1234';
//             await component.joinGame();

//             expect(mockSocketClientService.joinRoom).toHaveBeenCalledWith('1234');
//             expect(component.errorMessage).toBe('Room not found');
//         });

//         it('should handle exception thrown by joinRoom', async () => {
//             mockSocketClientService.joinRoom.and.throwError('Network error');

//             component.accessCode = '1234';
//             await component.joinGame();

//             expect(mockSocketClientService.joinRoom).toHaveBeenCalledWith('1234');
//             expect(component.errorMessage).toBe('Network error');
//         });

//         it('should handle non-Error exception thrown by joinRoom', async () => {
//             mockSocketClientService.joinRoom.and.callFake(async () => Promise.reject('Generic error'));

//             component.accessCode = '1234';
//             await component.joinGame();

//             expect(mockSocketClientService.joinRoom).toHaveBeenCalledWith('1234');
//             expect(component.errorMessage).toBe('Generic error');
//         });
//     });

//     describe('isAccessCodeValid', () => {
//         it('should return true for valid access code', () => {
//             expect(component.isAccessCodeValid('1234')).toBeTrue();
//             expect(component.errorMessage).toBe('');
//         });

//         it('should return false for access code with incorrect length', () => {
//             expect(component.isAccessCodeValid('123')).toBeFalse();
//             expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");

//             component.errorMessage = '';
//             expect(component.isAccessCodeValid('12345')).toBeFalse();
//             expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");
//         });

//         it('should return false for access code with non-numeric characters', () => {
//             expect(component.isAccessCodeValid('123A')).toBeFalse();
//             expect(component.errorMessage).toBe("Le code d'accès doit être un nombre à 4 chiffres.");
//         });
//     });

//     describe('closePopup', () => {
//         it('should emit cancelled event', () => {
//             spyOn(component.cancelled, 'emit');
//             component.closePopup();
//             expect(component.cancelled.emit).toHaveBeenCalledWith({ isCanceled: true });
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should remove socket event listeners', () => {
//             component.ngOnDestroy();
//             expect(mockSocketClientService.off).toHaveBeenCalledWith(SocketEvent.roomUpdated, jasmine.any(Function));
//             expect(mockSocketClientService.off).toHaveBeenCalledWith(SocketEvent.updateCurrentPlayer, jasmine.any(Function));
//         });
//     });

//     describe('roomUpdateListener', () => {
//         let roomUpdateListener: ((data: unknown) => void) | undefined;

//         beforeEach(() => {
//             roomUpdateListener = (mockSocketClientService.on as jasmine.Spy).calls.allArgs().find((args) => args[0] === SocketEvent.roomUpdated)?.[1];
//         });

//         it('should update player list and navigate when joined from home page', () => {
//             const mockData = { action: 'joined', playerId: 1, playerList: mockPlayerList };
//             if (roomUpdateListener) roomUpdateListener(mockData);

//             expect(mockPlayerService.setPlayerList).toHaveBeenCalledWith(mockData.playerList);
//             expect(mockRouter.navigate).toHaveBeenCalledWith(['/creation-form']);
//         });

//         it('should do nothing when action is not joined', () => {
//             const mockData = { action: 'otherAction', playerId: 1, playerList: mockPlayerList };

//             if (roomUpdateListener) roomUpdateListener(mockData);

//             expect(mockPlayerService.setPlayerList).not.toHaveBeenCalled();
//             expect(mockRouter.navigate).not.toHaveBeenCalled();
//         });

//         it('should do nothing when data is undefined', () => {
//             if (roomUpdateListener) roomUpdateListener(undefined);

//             expect(mockPlayerService.setPlayerList).not.toHaveBeenCalled();
//             expect(mockRouter.navigate).not.toHaveBeenCalled();
//         });
//     });

//     describe('playerUpdateListener', () => {
//         let playerUpdateListener: ((data: unknown) => void) | undefined;

//         beforeEach(() => {
//             playerUpdateListener = (mockSocketClientService.on as jasmine.Spy).calls
//                 .allArgs()
//                 .find((args) => args[0] === SocketEvent.updateCurrentPlayer)?.[1];
//         });

//         it('should update current player when action is currentPlayerUpdated', () => {
//             const mockPlayer = { id: '1', name: 'Test Player' } as Partial<Player> as Player;
//             const mockData = {
//                 action: 'currentPlayerUpdated',
//                 player: mockPlayer,
//             };

//             if (playerUpdateListener) playerUpdateListener(mockData);

//             expect(mockPlayerService.setCurrentPlayer).toHaveBeenCalledWith(mockPlayer);
//         });

//         it('should do nothing when action is not currentPlayerUpdated', () => {
//             const mockData = {
//                 action: 'otherAction',
//                 player: { id: '1', name: 'Player 1' },
//             };

//             if (playerUpdateListener) playerUpdateListener(mockData);

//             expect(mockPlayerService.setCurrentPlayer).not.toHaveBeenCalled();
//         });

//         it('should do nothing when data is undefined', () => {
//             if (playerUpdateListener) playerUpdateListener(undefined);

//             expect(mockPlayerService.setCurrentPlayer).not.toHaveBeenCalled();
//         });
//     });
// });
