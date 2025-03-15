import { ComponentFixture, fakeAsync, tick, TestBed } from '@angular/core/testing';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ErrorPopupComponent } from '@app/components/error-popup/error-popup.component';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { DiceOption, KICK_REDIRECT_DELAY } from '@common/constants';
import { Log, Player } from '@common/interfaces';
import { BehaviorSubject, of } from 'rxjs';
import { CreationFormPageComponent } from './creation-form-page.component';
import { SocketEvent } from '@common/socket-events';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';

describe('CreationFormPageComponent', () => {
    let component: CreationFormPageComponent;
    let fixture: ComponentFixture<CreationFormPageComponent>;
    let playerService: jasmine.SpyObj<PlayerService>;
    let socketService: jasmine.SpyObj<SocketClientService>;
    let routerSpy: jasmine.SpyObj<Router>;
    let errorPopupService: jasmine.SpyObj<ErrorPopupService>;
    const VALUE_ATTR = 4;
    const BONUS_ATTR = 6;

    beforeEach(async () => {
        const fakePlayersList$ = new BehaviorSubject<Player[]>([]);
        playerService = jasmine.createSpyObj(
            'PlayerService',
            ['getPlayer', 'getAttributes', 'checkAvatarAvailability', 'validatePlayer', 'updateAvatar'],
            {
                playerList$: fakePlayersList$.asObservable(),
            },
        );
        socketService = jasmine.createSpyObj('SocketClientService', ['emit', 'on', 'off']);

        const fakePlayer: Player = {
            id: 'fakeId123',
            name: 'TestPlayer',
            avatar: '',
            attributes: {
                health: 10,
                speed: 5,
                attack: 3,
                defense: 2,
                d6: DiceOption.NONE,
                d4: DiceOption.NONE,
                maxHealth: 1,
                movement: 5,
                action: 4,
            },
            roomId: 'room123',
            isOrganizer: false,
            isVirtual: false,
            isReady: false,
            isPlaying: false,
            isWinner: false,
            score: 0,
        };

        Object.defineProperty(playerService, 'getPlayer', {
            get: () => fakePlayer,
        });
        Object.defineProperty(playerService, 'getRoomPlayerCount', {
            get: () => 3,
        });
        // add this to fill the imgages
        playerService.checkAvatarAvailability.and.callFake((images) => images);

        routerSpy = jasmine.createSpyObj('Router', ['navigate']);
        errorPopupService = jasmine.createSpyObj('ErrorPopupService', ['showError', 'clearError', 'showLockError'], {
            errorLog$: of({ title: '', errors: [] }),
            isLockError$: of(false),
        });

        playerService.getAttributes.and.returnValue({
            vie: VALUE_ATTR,
            rapidite: VALUE_ATTR,
            attaque: VALUE_ATTR,
            defense: VALUE_ATTR,
        });

        await TestBed.configureTestingModule({
            imports: [CreationFormPageComponent, ErrorPopupComponent, ReactiveFormsModule],
            providers: [
                { provide: PlayerService, useValue: playerService },
                { provide: ActivatedRoute, useValue: { queryParams: { playerName: 'Test Player', avatar: 'test-avatar.png' } } },
                { provide: Router, useValue: routerSpy },
                { provide: ErrorPopupService, useValue: errorPopupService },
                { provide: SocketClientService, useValue: socketService },
                FormBuilder,
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(CreationFormPageComponent);
        component = fixture.componentInstance;
        component.ngOnInit();
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should update the selected avatar when changeImg is called', () => {
        component.changeImg(1);
        expect(component.images[component.currentImg].visible).toBeTrue();
    });

    it('should reset currentImg to 0 when exceeding last image index', () => {
        component.currentImg = component.images.length - 1;
        component.changeImg(1);
        expect(component.currentImg).toBe(0);
    });

    it('should reset currentImg to the last index when index lower than 0', () => {
        component.currentImg = 0;
        component.changeImg(-1);
        expect(component.currentImg).toBe(component.images.length - 1);
    });

    it('should update the correct attribute when onChange is called', () => {
        component.characterForm.patchValue({ selectedBonusAttribute: 'vie' });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'changeAttributeValue');
        component.onChange();
        fixture.detectChanges();
        expect(component['changeAttributeValue']).toHaveBeenCalledWith('vie');
        expect(component.characterForm.get('rapidite')?.value).toBe(VALUE_ATTR);
    });

    it('should update vie when onChange is called', () => {
        component.characterForm.patchValue({ selectedBonusAttribute: 'rapidite' });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'changeAttributeValue');
        component.onChange();
        fixture.detectChanges();
        expect(component['changeAttributeValue']).toHaveBeenCalledWith('rapidite');
        expect(component.characterForm.get('vie')?.value).toBe(VALUE_ATTR);
    });

    it('should correctly update the attribute value using changeAttributeValue', () => {
        component.characterForm.patchValue({ vie: VALUE_ATTR, rapidite: VALUE_ATTR });
        component['changeAttributeValue']('vie');
        expect(component.characterForm.get('vie')?.value).toBe(BONUS_ATTR);
        expect(component.characterForm.get('rapidite')?.value).toBe(VALUE_ATTR);
    });

    it('should apply d4 to defense is attaque is chosen as d6', () => {
        component.characterForm.patchValue({ selectedDiceAttribute: 'attaque' });
        component.applyDice();
        expect(component.characterForm.get('selectedD4')?.value).toBe('defense');
    });

    it('should apply d4 to attaque is defense is chosen as d6', () => {
        component.characterForm.patchValue({ selectedDiceAttribute: 'defense' });
        component.applyDice();
        expect(component.characterForm.get('selectedD4')?.value).toBe('attaque');
    });

    it('should call playerService methods on confirm', () => {
        component.characterForm.patchValue({
            name: 'Player1',
            avatar: 'avatar1.png',
            selectedBonusAttribute: 'vie',
            selectedDiceAttribute: 'attaque',
        });
        component.onConfirm();
        expect(playerService.validatePlayer).toHaveBeenCalledWith(component.currentPlayer);
    });

    it('should show error when form is invalid', () => {
        component.characterForm.patchValue({
            name: '',
            avatar: '',
            selectedBonusAttribute: '',
            selectedDiceAttribute: '',
        });
        fixture.detectChanges();

        component.onConfirm();
        const expectedErrorLog: Log = {
            title: 'Veuillez remplir tous les champs requis :',
            errors: ['Nom du personnage', 'Avatar non disponible', 'Attribut bonus', 'Dé'],
        };
        expect(errorPopupService.showError).toHaveBeenCalledWith(expectedErrorLog);
    });
    describe('validatePlayerListener', () => {
        it('should navigate to the wait page if response.sucess is true', () => {
            const data = {
                success: true,
                roomId: '123',
                error: '',
            };
            component['validatePlayerListener'](data);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/wait/room123']);
        });

        it('should do nothing if response.success is false and response.error is empty', () => {
            const data = {
                success: false,
                roomId: '123',
                error: '',
            };
            component['validatePlayerListener'](data);

            expect(routerSpy.navigate).not.toHaveBeenCalled();
        });
    });
    describe('roomLockedListener', () => {
        it('should show error when room is locked and player count is over 2', () => {
            component['roomLockedListener'](true);
            expect(component['socketService'].emit).toHaveBeenCalledWith(SocketEvent.leaveRoom, component.currentPlayer.roomId);
            expect(errorPopupService.showLockError).toHaveBeenCalledWith({
                title: 'La salle a été vérouillé.',
                errors: ['Veuillez réessayer ou quitter vers le menu.'],
            });
        });
        it('should not show error when room is not locked', () => {
            component['roomLockedListener'](false);
            expect(routerSpy.navigate).not.toHaveBeenCalled();
            expect(errorPopupService.showLockError).not.toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(playerService.getRoomPlayerCount).toEqual(3);
        });
    });
    describe('setImageCompoponent', () => {
        it('should reset the avatar when it is already taken by another player', () => {
            component.characterForm.patchValue({ avatar: 'oldAvatar.png' });
            component.currentImg = 0;
            component.images = [
                {
                    ownerId: 'OTHER_PLAYER_ID',
                    isTaken: true,
                    visible: true,
                    link: 'some-random-link.png',
                    index: 0,
                },
            ];
            component['setImageAvatar']();
            expect(component.characterForm.get('avatar')?.value).toBe('');
        });
    });
    describe('hasBeenKickedListener', () => {
        beforeEach(() => {
            socketService.emit.and.callThrough();
            routerSpy.navigate.and.callThrough();
            errorPopupService.showError.and.callThrough();
        });
        it('should handle player kick correctly', fakeAsync(() => {
            const playerId = component.currentPlayer.id;
            const expectedErrorLog = {
                title: 'Vous allez être redirigé vers le menu.',
                errors: ['Raison: Vous avez été exclu de la partie.'],
            };

            component['hasBeenKickedListener'](playerId);

            expect(socketService.emit).toHaveBeenCalledWith(SocketEvent.leaveRoom, component.currentPlayer.roomId);
            expect(errorPopupService.showError).toHaveBeenCalledWith(expectedErrorLog);

            tick(KICK_REDIRECT_DELAY);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
        }));

        it('should handle allPlayers kick correctly', fakeAsync(() => {
            const expectedErrorLog = {
                title: 'Vous allez être redirigé vers le menu.',
                errors: ["Raison: L'hôte s'est déconnecté de la partie."],
            };

            component['hasBeenKickedListener']('allPlayers');

            expect(socketService.emit).toHaveBeenCalledWith(SocketEvent.leaveRoom, component.currentPlayer.roomId);
            expect(errorPopupService.showError).toHaveBeenCalledWith(expectedErrorLog);
            tick(KICK_REDIRECT_DELAY);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
        }));

        it('should do nothing if another player is kicked', () => {
            component['hasBeenKickedListener']('anotherPlayerId');

            expect(socketService.emit).not.toHaveBeenCalled();
            expect(errorPopupService.showError).toHaveBeenCalled();
            expect(routerSpy.navigate).not.toHaveBeenCalled();
        });
    });
});
