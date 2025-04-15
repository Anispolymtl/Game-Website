/* eslint-disable max-lines */
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationPopupComponent } from '@app/components/notification-popup/notification-popup.component';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { KICK_REDIRECT_DELAY } from '@common/constants';
import { DiceOption, ItemType } from '@common/enums';
import { JoinRoomResponse, Log, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, of } from 'rxjs';
import { CreationFormPageComponent } from './creation-form-page.component';

describe('CreationFormPageComponent', () => {
    let component: CreationFormPageComponent;
    let fixture: ComponentFixture<CreationFormPageComponent>;
    let playerService: jasmine.SpyObj<PlayerService>;
    let socketService: jasmine.SpyObj<SocketClientService>;
    let routerSpy: jasmine.SpyObj<Router>;
    let notificationPopupService: jasmine.SpyObj<NotificationPopupService>;
    const VALUE_ATTR = 4;
    const BONUS_ATTR = 6;
    const fakePlayer: Player = {
        id: 'fakeId123',
        name: 'TestPlayer',
        avatar: 1,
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
            evade: 1,
        },
        roomId: 'room123',
        isOrganizer: false,
        isVirtual: false,
        isReady: false,
        isPlaying: false,
        isActive: false,
        isWinner: false,
        score: 0,
        inventory: [] as ItemType[],
    };

    beforeEach(async () => {
        const fakePlayersList$ = new BehaviorSubject<Player[]>([]);
        const PLAYER_COUNT = 3;
        playerService = jasmine.createSpyObj(
            'PlayerService',
            ['getPlayer', 'getAttributes', 'checkAvatarAvailability', 'validatePlayer', 'updateAvatar'],
            {
                playerList$: fakePlayersList$.asObservable(),
            },
        );
        socketService = jasmine.createSpyObj('SocketClientService', ['emit', 'on', 'off', 'setRefreshFlag']);

        Object.defineProperty(playerService, 'getPlayer', {
            get: () => fakePlayer,
        });
        Object.defineProperty(playerService, 'getRoomPlayerCount', {
            get: () => PLAYER_COUNT,
        });
        playerService.checkAvatarAvailability.and.callFake((images) => images);

        routerSpy = jasmine.createSpyObj('Router', ['navigate']);
        notificationPopupService = jasmine.createSpyObj('NotificationPopupService', ['showError', 'clearError', 'showLockError'], {
            errorLog$: of({ title: '', errors: [] }),
            isLockError$: of(false),
        });

        playerService.getAttributes.and.returnValue({
            health: VALUE_ATTR,
            speed: VALUE_ATTR,
            attack: VALUE_ATTR,
            defense: VALUE_ATTR,
        });

        await TestBed.configureTestingModule({
            imports: [CreationFormPageComponent, NotificationPopupComponent, ReactiveFormsModule],
            providers: [
                { provide: PlayerService, useValue: playerService },
                { provide: ActivatedRoute, useValue: { queryParams: of({ playerName: 'Test Player', avatar: 'test-avatar.png' }) } },
                { provide: Router, useValue: routerSpy },
                { provide: NotificationPopupService, useValue: notificationPopupService },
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

    it('should call setRefreshFlag when beforeUnloadHandler is triggered', () => {
        component.beforeUnloadHandler();
        expect(socketService.setRefreshFlag).toHaveBeenCalled();
    });

    it('should reset attributes to default values', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const resetSpy = spyOn<any>(component, 'resetAttributes').and.callThrough();

        component.characterForm.patchValue({
            health: 10,
            speed: 8,
            attack: 9,
            defense: 7,
            selectedBonusAttribute: 'health',
            selectedDiceAttribute: 'defense',
            selectedD4: 'attack',
        });

        resetSpy.call(component);

        expect(resetSpy).toHaveBeenCalled();

        expect(component.characterForm.get('health')?.value).toBe(VALUE_ATTR);
        expect(component.characterForm.get('speed')?.value).toBe(VALUE_ATTR);
        expect(component.characterForm.get('attack')?.value).toBe(VALUE_ATTR);
        expect(component.characterForm.get('defense')?.value).toBe(VALUE_ATTR);
        expect(component.characterForm.get('selectedBonusAttribute')?.value).toBe('');
        expect(component.characterForm.get('selectedDiceAttribute')?.value).toBe('');
        expect(component.characterForm.get('selectedD4')?.value).toBe('');
    });

    it('should call playerService.checkAvatarAvailability when updateAvatarsAvailability is called', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component['updateAvatarsAvailability']();
        expect(playerService.checkAvatarAvailability).toHaveBeenCalledWith(component.images);
    });

    it('should set current player attributes correctly when form is submitted', () => {
        const formInput = {
            name: 'PlayerName',
            health: 8,
            speed: 6,
            attack: 7,
            defense: 5,
            selectedDiceAttribute: 'attack',
        };
        component.characterForm.patchValue(formInput);

        component['setCurrentPlayerAttributes']();

        expect(component.currentPlayer.name).toBe('PlayerName');
        expect(component.currentPlayer.attributes.health).toBe(formInput.health);
        expect(component.currentPlayer.attributes.maxHealth).toBe(formInput.health);
        expect(component.currentPlayer.attributes.speed).toBe(formInput.speed);
        expect(component.currentPlayer.attributes.attack).toBe(formInput.attack);
        expect(component.currentPlayer.attributes.defense).toBe(formInput.defense);
        expect(component.currentPlayer.attributes.d6).toBe(DiceOption.ATTACK);
        expect(component.currentPlayer.attributes.d4).toBe(DiceOption.DEFENSE);
    });

    it('should set current player attributes correctly with defense dice', () => {
        component.characterForm.patchValue({
            name: 'PlayerName',
            health: 8,
            speed: 7,
            attack: 6,
            defense: 5,
            selectedDiceAttribute: 'defense',
        });

        component['setCurrentPlayerAttributes']();

        expect(component.currentPlayer.attributes.d6).toBe(DiceOption.DEFENSE);
        expect(component.currentPlayer.attributes.d4).toBe(DiceOption.ATTACK);
    });

    it('should set image avatar and update player when avatar is available', () => {
        const mockImageInfo = {
            ownerId: '',
            isTaken: false,
            visible: true,
            link: 'avatar-link.png',
            index: 12,
        };
        component.images[component.currentImgIndex] = mockImageInfo;

        component['setImageAvatar']();

        expect(component.images[component.currentImgIndex].ownerId).toBe('fakeId123');
        expect(component.images[component.currentImgIndex].isTaken).toBeTrue();
        expect(component.characterForm.get('avatar')?.value).toBe('avatar-link.png');
        expect(component.currentPlayer.avatar).toBe(mockImageInfo.index);
        expect(playerService.updateAvatar).toHaveBeenCalledWith(component.currentPlayer);
    });

    it('should show error when validatePlayerListener receives an error', () => {
        const response = {
            success: false,
            roomId: 'room123',
            error: 'Invalid player data',
        };

        component['validatePlayerListener'](response);

        expect(notificationPopupService.showError).toHaveBeenCalledWith({
            title: 'Erreur lors de la validation',
            errors: ['Invalid player data'],
        });
    });

    it('should should navigate to wait page if validatePlayerListener receives a success', () => {
        const response: JoinRoomResponse = {
            success: true,
            roomId: 'room123',
            error: '',
        };

        component['validatePlayerListener'](response);

        expect(notificationPopupService.showError).not.toHaveBeenCalled();
        expect(routerSpy.navigate).toHaveBeenCalled();
    });

    it('should emit leaveRoom when room is locked and player count is > 2', () => {
        component.currentPlayer = {
            ...fakePlayer,
            roomId: 'testRoomId',
        };

        component['roomLockedListener'](true);

        expect(socketService.emit).toHaveBeenCalledWith(SocketEvent.LeaveRoom, 'testRoomId');
        expect(notificationPopupService.showLockError).toHaveBeenCalled();
    });

    it('should emit leaveRoom when player is kicked out of room', fakeAsync(() => {
        const mockError: Log = { title: 'Vous allez être redirigé vers le menu.', errors: ['Raison: Vous avez été exclu de la partie.'] };

        component.currentPlayer = fakePlayer;

        component['hasBeenKickedListener'](fakePlayer.id);

        expect(socketService.emit).toHaveBeenCalledWith(SocketEvent.LeaveRoom, fakePlayer.roomId);
        tick(KICK_REDIRECT_DELAY);
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
        expect(notificationPopupService.showError).toHaveBeenCalledWith(mockError);
    }));

    it('should emit leaveRoom when everyone is kicked out of room', fakeAsync(() => {
        const mockError: Log = { title: 'Vous allez être redirigé vers le menu.', errors: ["Raison: L'hôte s'est déconnecté de la partie."] };

        component.currentPlayer = fakePlayer;

        component['hasBeenKickedListener']('allPlayers');

        expect(socketService.emit).toHaveBeenCalledWith(SocketEvent.LeaveRoom, fakePlayer.roomId);
        tick(KICK_REDIRECT_DELAY);
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
        expect(notificationPopupService.showError).toHaveBeenCalledWith(mockError);
    }));

    it('should unsubscribe and remove socket listeners on component destruction', () => {
        const subscriptionSpy = spyOn(component['playerListSubscription'], 'unsubscribe');
        component.ngOnDestroy();

        expect(subscriptionSpy).toHaveBeenCalled();
        expect(socketService.off).toHaveBeenCalledWith(SocketEvent.ValidateCurrentPlayer, component['validatePlayerListener']);
        expect(socketService.off).toHaveBeenCalledWith(SocketEvent.RoomLocked, component['roomLockedListener']);
        expect(socketService.off).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, component['hasBeenKickedListener']);
    });

    it('should return the name form control', () => {
        const nameControl = component.nameControl;
        expect(nameControl).toBe(component.characterForm.get('name') as FormControl);
    });

    it('should show all required errors when form is completely empty', () => {
        component.characterForm.patchValue({
            name: '',
            avatar: '',
            selectedBonusAttribute: '',
            selectedDiceAttribute: '',
        });

        component.onConfirm();

        const expectedErrorLog: Log = {
            title: 'Veuillez remplir tous les champs requis :',
            errors: ['Nom du personnage', 'Avatar non disponible', 'Attribut bonus', 'Dé'],
        };
        expect(notificationPopupService.showError).toHaveBeenCalledWith(expectedErrorLog);
    });

    it('should return early when keydown event is triggered with a key other than Enter', () => {
        const keyboardEvent = new KeyboardEvent('keydown', { key: 'Space' });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const setAttributesSpy = spyOn<any>(component, 'setCurrentPlayerAttributes');
        playerService.validatePlayer.calls.reset();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const throwErrorSpy = spyOn<any>(component, 'throwFormError');

        component.onConfirm(keyboardEvent);

        expect(setAttributesSpy).not.toHaveBeenCalled();
        expect(playerService.validatePlayer).not.toHaveBeenCalled();
        expect(throwErrorSpy).not.toHaveBeenCalled();
    });

    it('should show specific errors when form is partially filled', () => {
        component.characterForm.patchValue({
            name: 'PlayerName',
            avatar: '',
            selectedBonusAttribute: 'health',
            selectedDiceAttribute: '',
        });

        component.onConfirm();

        const expectedErrorLog: Log = {
            title: 'Veuillez remplir tous les champs requis :',
            errors: ['Avatar non disponible', 'Dé'],
        };
        expect(notificationPopupService.showError).toHaveBeenCalledWith(expectedErrorLog);
    });

    it('should set up socket listeners correctly', () => {
        component['setupSocketListener']();

        expect(socketService.off).toHaveBeenCalledWith(SocketEvent.ValidateCurrentPlayer, component['validatePlayerListener']);
        expect(socketService.off).toHaveBeenCalledWith(SocketEvent.RoomLocked, component['roomLockedListener']);
        expect(socketService.off).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, component['hasBeenKickedListener']);

        expect(socketService.on).toHaveBeenCalledWith(SocketEvent.ValidateCurrentPlayer, component['validatePlayerListener']);
        expect(socketService.on).toHaveBeenCalledWith(SocketEvent.RoomLocked, component['roomLockedListener']);
        expect(socketService.on).toHaveBeenCalledWith(SocketEvent.PlayerRemoved, component['hasBeenKickedListener']);
    });

    it('should create a Log object with the provided title and error', () => {
        const log = component['setError']('Test Title', 'Test Error');

        expect(log).toEqual({
            title: 'Test Title',
            errors: ['Test Error'],
        });
    });

    it('should adjust the index correctly when changing image', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).currentImg = 1;
        component.images = [
            { ownerId: '', isTaken: false, visible: false, link: 'avatar1.png', index: 0 },
            { ownerId: 'fakeId123', isTaken: true, visible: true, link: 'avatar2.png', index: 1 },
            { ownerId: '', isTaken: false, visible: false, link: 'avatar3.png', index: 2 },
        ];

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'setImageAvatar');

        component.changeImg(1);

        expect(component.currentImgIndex).toBe(2);
        expect(component.images[1].visible).toBeFalse();
        expect(component.images[2].visible).toBeTrue();
        expect(component['setImageAvatar']).toHaveBeenCalledWith(2);
    });

    it('should clear avatar when it is taken by another player', () => {
        component.images[component.currentImgIndex] = {
            ownerId: 'anotherPlayerId',
            isTaken: true,
            visible: true,
            link: 'avatar-link.png',
            index: 12,
        };

        component['setImageAvatar']();

        expect(component.characterForm.get('avatar')?.value).toBe(undefined);
        expect(component.currentPlayer.avatar).toBeUndefined();
        expect(playerService.updateAvatar).toHaveBeenCalledWith(component.currentPlayer);
    });

    it('should not update avatar when it is already owned by the current player', () => {
        component.images[component.currentImgIndex] = {
            ownerId: 'fakeId123',
            isTaken: true,
            visible: true,
            link: 'avatar-link.png',
            index: 12,
        };

        playerService.updateAvatar.calls.reset();
        component['setImageAvatar']();

        expect(playerService.updateAvatar).not.toHaveBeenCalled();
    });

    it('should set health to default and speed to bonus when speed is selected', () => {
        component.characterForm.patchValue({
            selectedBonusAttribute: 'speed',
            health: 10,
            speed: 5,
        });

        component.onChange();

        expect(component.characterForm.get('health')?.value).toBe(VALUE_ATTR);
        expect(component.characterForm.get('speed')?.value).toBe(BONUS_ATTR);
    });

    it('should set speed to default and health to bonus when health is selected', () => {
        component.characterForm.patchValue({
            selectedBonusAttribute: 'health',
            health: 10,
            speed: 5,
        });

        component.onChange();

        expect(component.characterForm.get('speed')?.value).toBe(VALUE_ATTR);
        expect(component.characterForm.get('health')?.value).toBe(BONUS_ATTR);
    });

    it('should handle attaque as bonus attribute correctly', () => {
        component.characterForm.patchValue({
            selectedBonusAttribute: 'attack',
        });

        component.onChange();

        expect(component.characterForm.get('attack')?.value).toBe(BONUS_ATTR);
    });

    it('should handle defense as bonus attribute correctly', () => {
        component.characterForm.patchValue({
            selectedBonusAttribute: 'defense',
        });

        component.onChange();

        expect(component.characterForm.get('defense')?.value).toBe(BONUS_ATTR);
    });

    it('should release ownership of current image when changing to another', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).currentImg = 0;
        component.images = [
            { ownerId: 'fakeId123', isTaken: true, visible: true, link: 'avatar1.png', index: 0 },
            { ownerId: '', isTaken: false, visible: false, link: 'avatar2.png', index: 1 },
        ];

        component.changeImg(1);

        expect(component.images[0].ownerId).toBe('');
        expect(component.images[0].isTaken).toBeFalse();
    });

    it('should handle roomLockedListener with undefined parameter', () => {
        component['roomLockedListener'](undefined);
        expect(socketService.emit).not.toHaveBeenCalled();
        expect(notificationPopupService.showLockError).not.toHaveBeenCalled();
    });

    it('should handle hasBeenKickedListener with undefined playerId', () => {
        component['hasBeenKickedListener'](undefined);
        expect(socketService.emit).not.toHaveBeenCalled();
        expect(notificationPopupService.showError).toHaveBeenCalledWith({ title: '', errors: [] });
    });

    it('should apply attack to dice correctly', () => {
        component.characterForm.patchValue({ selectedDiceAttribute: 'attack' });

        component.applyDice();

        expect(component.characterForm.get('selectedD4')?.value).toBe('defense');
    });

    it('should apply defense to dice correctly', () => {
        component.characterForm.patchValue({ selectedDiceAttribute: 'defense' });

        component.applyDice();

        expect(component.characterForm.get('selectedD4')?.value).toBe('attack');
    });

    it('should show error when name is too long', () => {
        component.characterForm.patchValue({
            name: 'ThisNameIsTooLongForTheFormValidation',
            avatar: 'avatar.png',
            selectedBonusAttribute: 'health',
            selectedDiceAttribute: 'attack',
        });

        component.onConfirm();
        expect(notificationPopupService.showError).toHaveBeenCalled();
        expect(playerService.validatePlayer).not.toHaveBeenCalled();
    });

    it('should set player attributes and call validatePlayer when form is valid', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'setCurrentPlayerAttributes').and.callThrough();

        component.characterForm.patchValue({
            name: 'ValidName',
            avatar: 'avatar.png',
            selectedBonusAttribute: 'health',
            selectedDiceAttribute: 'attack',
        });

        component.onConfirm();

        expect(component['setCurrentPlayerAttributes']).toHaveBeenCalled();
        expect(playerService.validatePlayer).toHaveBeenCalledWith(component.currentPlayer);
    });

    it('should use provided index when calling setImageAvatar', () => {
        component.images = [
            { ownerId: '', isTaken: false, visible: false, link: 'avatar1.png', index: 0 },
            { ownerId: '', isTaken: false, visible: false, link: 'avatar2.png', index: 1 },
        ];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).currentImg = 1;

        component['setImageAvatar'](1);

        expect(component.characterForm.get('avatar')?.value).toBe('avatar2.png');
        expect(component.currentPlayer.avatar).toBe(1);
    });
});
