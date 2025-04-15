import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ChooseAvatarComponent } from '@app/components/choose-avatar/choose-avatar.component';
import { ChooseBonusComponent } from '@app/components/choose-bonus/choose-bonus.component';
import { InitialAttributesComponent } from '@app/components/initial-attributes/initial-attributes.component';
import { InputNameComponent } from '@app/components/input-name/input-name.component';
import { NotificationPopupComponent } from '@app/components/notification-popup/notification-popup.component';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import {
    BONUS_ATTRIBUTE_VALUE,
    DEFAULT_ATTRIBUTE_VALUE,
    DEFAULT_INDEX,
    INITIAL_ATTRIBUTES,
    INITIAL_IMAGES,
    DEFAULT_INDEX,
    INITIAL_ATTRIBUTES,
    INITIAL_IMAGES,
    KICK_REDIRECT_DELAY,
    MAX_NAME_CHARACTERS,
    MIN_NAME_CHARACTERS,
} from '@common/constants';
import { DiceOption } from '@common/enums';
import { AvatarImage, BasicAttributes, JoinRoomResponse, Log, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-creation-form-page',
    standalone: true,
    imports: [
        RouterLink,
        ReactiveFormsModule,
        FormsModule,
        CommonModule,
        InputNameComponent,
        ChooseAvatarComponent,
        InitialAttributesComponent,
        ChooseBonusComponent,
        NotificationPopupComponent,
    ],
    templateUrl: './creation-form-page.component.html',
    styleUrls: ['./creation-form-page.component.scss'],
})
export class CreationFormPageComponent implements OnInit, OnDestroy {
    characterForm: FormGroup;
    images: AvatarImage[];
    attributes: BasicAttributes[];
    currentPlayer: Player;

    private _currentImg: number;

    private playerListSubscription: Subscription;
    private fb: FormBuilder;
    private router: Router;
    private playerService: PlayerService;
    private notificationService: NotificationPopupService;
    private socketService: SocketClientService;

    constructor() {
        this.fb = inject(FormBuilder);
        this.router = inject(Router);
        this.playerService = inject(PlayerService);
        this.notificationService = inject(NotificationPopupService);
        this.socketService = inject(SocketClientService);
        this._currentImg = DEFAULT_INDEX;
        this.images = INITIAL_IMAGES;
        this.attributes = INITIAL_ATTRIBUTES;
        this.currentPlayer = this.playerService.getPlayer;
        this.setupSocketListener();

        if (!sessionStorage.getItem('creationFormVisited')) {
            sessionStorage.setItem('creationFormVisited', 'true');
        } else {
            this.router.navigate(['/home']);
        }
    }

    get nameControl(): FormControl {
        return this.characterForm.get('name') as FormControl;
    }

    get currentImgIndex(): number {
        return this._currentImg;
    }

    @HostListener('window:beforeunload', ['$event'])
    beforeUnloadHandler() {
        this.socketService.setRefreshFlag();
    }

    ngOnInit(): void {
        this.setupCharacterForm();
        this.resetAttributes();

        if (!this.playerListSubscription) {
            this.playerListSubscription = this.playerService.playerList$.subscribe(() => {
                this.updateAvatarsAvailability();
                if (!this.images[this._currentImg].isTaken) {
                    this.setImageAvatar();
                }
            });
        }
    }

    ngOnDestroy(): void {
        if (this.playerListSubscription) {
            this.playerListSubscription.unsubscribe();
        }
        this.socketService.off(SocketEvent.ValidateCurrentPlayer, this.validatePlayerListener);
        this.socketService.off(SocketEvent.RoomLocked, this.roomLockedListener);
        this.socketService.off(SocketEvent.PlayerRemoved, this.hasBeenKickedListener);
    }

    changeImg(index: number): void {
        this.images[this._currentImg].visible = false;
        if (this.images[this._currentImg].ownerId === this.currentPlayer.id) {
            this.images[this._currentImg].ownerId = '';
            this.images[this._currentImg].isTaken = false;
        }
        this._currentImg = (this._currentImg + index + this.images.length) % this.images.length;

        this.images[this._currentImg].visible = true;
        this.setImageAvatar(this._currentImg);
    }

    onChange(): void {
        const selectedAttribute = this.characterForm.get('selectedBonusAttribute')?.value;
        this.characterForm.patchValue({ [selectedAttribute === 'health' ? 'speed' : 'health']: DEFAULT_ATTRIBUTE_VALUE });
        this.changeAttributeValue(selectedAttribute);
    }

    applyDice(): void {
        const selectedAttribute = this.characterForm.get('selectedDiceAttribute')?.value;
        this.characterForm.patchValue({ selectedD4: selectedAttribute === 'attack' ? 'defense' : 'attack' });
    }

    onConfirm(event?: KeyboardEvent): void {
        if (event && event.type === 'keydown' && event.key !== 'Enter') {
            return;
        }

        if (this.characterForm.valid) {
            this.setCurrentPlayerAttributes();
            this.playerService.validatePlayer(this.currentPlayer);
        } else {
            this.throwFormError();
        }
    }

    private throwFormError(): void {
        const errors: string[] = [];
        if (!this.characterForm.get('name')?.value) {
            errors.push('Nom du personnage');
        }
        if (!this.characterForm.get('avatar')?.value) {
            errors.push('Avatar non disponible');
        }
        if (!this.characterForm.get('selectedBonusAttribute')?.value) {
            errors.push('Attribut bonus');
        }
        if (!this.characterForm.get('selectedDiceAttribute')?.value) {
            errors.push('Dé');
        }
        const errorLog: Log = {
            title: 'Veuillez remplir tous les champs requis :',
            errors,
        };
        this.notificationService.showError(errorLog);
    }

    private updateAvatarsAvailability(): void {
        this.images = this.playerService.checkAvatarAvailability(this.images);
    }

    private resetAttributes(): void {
        this.characterForm.patchValue({
            health: DEFAULT_ATTRIBUTE_VALUE,
            speed: DEFAULT_ATTRIBUTE_VALUE,
            attack: DEFAULT_ATTRIBUTE_VALUE,
            defense: DEFAULT_ATTRIBUTE_VALUE,
            selectedBonusAttribute: '',
            selectedDiceAttribute: '',
            selectedD4: '',
        });
    }

    private setupCharacterForm(): void {
        const attributes = this.playerService.getAttributes();
        this.characterForm = this.fb.group({
            name: ['', [Validators.required, Validators.maxLength(MAX_NAME_CHARACTERS), Validators.minLength(MIN_NAME_CHARACTERS)]],
            avatar: ['', [Validators.required]],
            health: [attributes.health],
            speed: [attributes.speed],
            attack: [attributes.attack],
            defense: [attributes.defense],
            selectedBonusAttribute: ['', Validators.required],
            selectedDiceAttribute: ['', Validators.required],
            selectedD4: [''],
        });
    }

    private setupSocketListener(): void {
        this.socketService.off(SocketEvent.ValidateCurrentPlayer, this.validatePlayerListener);
        this.socketService.off(SocketEvent.RoomLocked, this.roomLockedListener);
        this.socketService.off(SocketEvent.PlayerRemoved, this.hasBeenKickedListener);

        this.socketService.on(SocketEvent.ValidateCurrentPlayer, this.validatePlayerListener);
        this.socketService.on(SocketEvent.RoomLocked, this.roomLockedListener);
        this.socketService.on(SocketEvent.PlayerRemoved, this.hasBeenKickedListener);
    }

    private changeAttributeValue(attribute: string): void {
        if (attribute) {
            this.characterForm.patchValue({
                [attribute]: BONUS_ATTRIBUTE_VALUE,
            });
        }
    }

    private setCurrentPlayerAttributes() {
        const playerName = this.characterForm.get('name')?.value;
        const attributes = {
            vie: this.characterForm.get('health')?.value,
            rapidite: this.characterForm.get('speed')?.value,
            attaque: this.characterForm.get('attack')?.value,
            defense: this.characterForm.get('defense')?.value,
        };
        const dice6 = this.characterForm.get('selectedDiceAttribute')?.value === 'attack' ? DiceOption.ATTACK : DiceOption.DEFENSE;
        const dice4 = dice6 === DiceOption.ATTACK ? DiceOption.DEFENSE : DiceOption.ATTACK;
        this.currentPlayer.name = playerName;
        this.currentPlayer.attributes = {
            ...this.currentPlayer.attributes,
            health: attributes.vie,
            maxHealth: attributes.vie,
            speed: attributes.rapidite,
            attack: attributes.attaque,
            defense: attributes.defense,
            d6: dice6,
            d4: dice4,
        };
    }

    private setImageAvatar(index: number = 0): void {
        if (this.images[this._currentImg].ownerId === '' && !this.images[this._currentImg].isTaken && this.currentPlayer.id) {
            this.images[this._currentImg].ownerId = this.currentPlayer.id;
            this.characterForm.patchValue({ avatar: this.images[index].link });
            this.currentPlayer.avatar = this.images[this._currentImg].index;
            this.images[this._currentImg].isTaken = true;

            this.playerService.updateAvatar(this.currentPlayer);
        } else if (this.images[this._currentImg].ownerId !== this.currentPlayer.id && this.images[this._currentImg].isTaken) {
            this.characterForm.patchValue({ avatar: undefined });
            delete this.currentPlayer.avatar;

            this.playerService.updateAvatar(this.currentPlayer);
        }
    }

    private validatePlayerListener = (response?: JoinRoomResponse) => {
        if (response && response.error) {
            this.notificationService.showError(this.setError('Erreur lors de la validation', response.error));
        }
        if (response && response.success) {
            this.router.navigate([`/wait/${this.currentPlayer.roomId}`]);
        }
    };

    private roomLockedListener = () => {
        this.socketService.emit(SocketEvent.LeaveRoom, this.currentPlayer.roomId);
        this.notificationService.showLockError(this.setError('La salle a été vérouillé.', 'Veuillez réessayer ou quitter vers le menu.'));
    };

    private hasBeenKickedListener = (playerId?: string) => {
        let errorLog: Log = { title: '', errors: [] };
        if (playerId && playerId === this.currentPlayer.id) {
            this.socketService.emit(SocketEvent.LeaveRoom, this.currentPlayer.roomId);
            errorLog = this.setError('Vous allez être redirigé vers le menu.', 'Raison: Vous avez été exclu de la partie.');
        } else if (playerId && playerId === 'allPlayers') {
            this.socketService.emit(SocketEvent.LeaveRoom, this.currentPlayer.roomId);
            errorLog = this.setError('Vous allez être redirigé vers le menu.', "Raison: L'hôte s'est déconnecté de la partie.");
        }
        setTimeout(() => {
            this.router.navigate(['/home']);
        }, KICK_REDIRECT_DELAY);
        this.notificationService.showError(errorLog);
    };

    private setError(title: string, error: string): Log {
        const errors: string[] = [];
        errors.push(error);
        const errorLog: Log = {
            title,
            errors,
        };
        return errorLog;
    }

    private validatePlayerListener = (response?: JoinRoomResponse) => {
        if (response && response.error) {
            this.notificationService.showError(this.setError('Erreur lors de la validation', response.error));
        }
        if (response && response.success) {
            this.router.navigate([`/wait/${this.currentPlayer.roomId}`]);
        }
    };

    private roomLockedListener = () => {
        this.socketService.emit(SocketEvent.LeaveRoom, this.currentPlayer.roomId);
        this.notificationService.showLockError(this.setError('La salle a été vérouillé.', 'Veuillez réessayer ou quitter vers le menu.'));
    };

    private hasBeenKickedListener = (playerId?: string) => {
        let errorLog: Log = { title: '', errors: [] };
        if (playerId && playerId === this.currentPlayer.id) {
            this.socketService.emit(SocketEvent.LeaveRoom, this.currentPlayer.roomId);
            errorLog = this.setError('Vous allez être redirigé vers le menu.', 'Raison: Vous avez été exclu de la partie.');
        } else if (playerId && playerId === 'allPlayers') {
            this.socketService.emit(SocketEvent.LeaveRoom, this.currentPlayer.roomId);
            errorLog = this.setError('Vous allez être redirigé vers le menu.', "Raison: L'hôte s'est déconnecté de la partie.");
        }
        setTimeout(() => {
            this.router.navigate(['/home']);
        }, KICK_REDIRECT_DELAY);
        this.notificationService.showError(errorLog);
    };

    private setError(title: string, error: string): Log {
        const errors: string[] = [];
        errors.push(error);
        const errorLog: Log = {
            title,
            errors,
        };
        return errorLog;
    }
}
