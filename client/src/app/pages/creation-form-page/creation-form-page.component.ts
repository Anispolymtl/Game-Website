import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ChooseAvatarComponent } from '@app/components/choose-avatar/choose-avatar.component';
import { ChooseBonusComponent } from '@app/components/choose-bonus/choose-bonus.component';
import { ErrorPopupComponent } from '@app/components/error-popup/error-popup.component';
import { InitialAttributesComponent } from '@app/components/initial-attributes/initial-attributes.component';
import { InputNameComponent } from '@app/components/input-name/input-name.component';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import {
    BONUS_ATTRIBUTE_VALUE,
    DEFAULT_ATTRIBUTE_VALUE,
    DEFAULT_IMAGE_INDEX,
    DiceOption,
    initialAttributes,
    initialImages,
    KICK_REDIRECT_DELAY,
    MAX_LENGTH_NAME,
    MIN_LENGTH_NAME,
    NAME_TAKEN_DELAY,
} from '@common/constants';
import { AvatarImage, Log, Player } from '@common/interfaces';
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
        ErrorPopupComponent,
    ],
    templateUrl: './creation-form-page.component.html',
    styleUrls: ['./creation-form-page.component.scss'],
})
export class CreationFormPageComponent implements OnInit, OnDestroy {
    characterForm: FormGroup;
    currentImg: number;
    images: AvatarImage[];
    attributes: { name: string; key: string; description: string }[];
    currentPlayer: Player;
    isValidated: boolean;

    private playerListSubscription: Subscription;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private playerService: PlayerService,
        private errorService: ErrorPopupService,
        private socketService: SocketClientService,
    ) {
        this.isValidated = false;
        this.currentImg = DEFAULT_IMAGE_INDEX;
        this.images = initialImages;
        this.attributes = initialAttributes;
        this.currentPlayer = this.playerService.getPlayer;
        this.socketService.on(SocketEvent.validateCurrentPlayer, this.validatePlayerListener);
        this.socketService.on(SocketEvent.roomLocked, this.roomLockedListener);
        this.socketService.on(SocketEvent.playerRemoved, this.hasBeenKickedListener);
    }

    get nameControl(): FormControl {
        return this.characterForm.get('name') as FormControl;
    }

    ngOnInit(): void {
        const attributes = this.playerService.getAttributes();
        this.characterForm = this.fb.group({
            name: ['', [Validators.required, Validators.maxLength(MAX_LENGTH_NAME), Validators.minLength(MIN_LENGTH_NAME)]],
            avatar: ['', Validators.required],
            vie: [attributes.vie],
            rapidite: [attributes.rapidite],
            attaque: [attributes.attaque],
            defense: [attributes.defense],
            selectedBonusAttribute: ['', Validators.required],
            selectedDiceAttribute: ['', Validators.required],
            selectedD4: [''],
        });

        if (!this.playerListSubscription) {
            this.playerListSubscription = this.playerService.playerList$.subscribe(() => {
                this.updateAvatarsAvailability();
                if (this.currentPlayer.avatar === '' && this.images[this.currentImg].isTaken === false) {
                    this.setImageAvatar();
                }
            });
        }
        this.resetAttributes();
        this.setImageAvatar();
        // console.log('CurrentPlayer: ', this.currentPlayer);
    }

    ngOnDestroy(): void {
        if (this.playerListSubscription) {
            this.playerListSubscription.unsubscribe();
        }
        this.socketService.off(SocketEvent.validateCurrentPlayer, this.validatePlayerListener);
        this.socketService.off(SocketEvent.roomLocked, this.roomLockedListener);
        this.socketService.off(SocketEvent.playerRemoved, this.hasBeenKickedListener);
    }

    resetAttributes(): void {
        this.characterForm.patchValue({
            vie: DEFAULT_ATTRIBUTE_VALUE,
            rapidite: DEFAULT_ATTRIBUTE_VALUE,
            attaque: DEFAULT_ATTRIBUTE_VALUE,
            defense: DEFAULT_ATTRIBUTE_VALUE,
            selectedBonusAttribute: '',
            selectedDiceAttribute: '',
            selectedD4: '',
        });
    }

    changeImg(index: number): void {
        this.images[this.currentImg].visible = false;
        if (this.images[this.currentImg].ownerId === this.currentPlayer.id) {
            this.images[this.currentImg].ownerId = '';
            this.images[this.currentImg].isTaken = false;
        }
        this.currentImg += index;

        if (this.currentImg > this.images.length - 1) {
            this.currentImg = 0;
        }
        if (this.currentImg < 0) {
            this.currentImg = this.images.length - 1;
        }
        this.images[this.currentImg].visible = true;
        this.setImageAvatar(this.currentImg);
    }

    updateAvatarsAvailability(): void {
        this.images = this.playerService.checkAvatarAvailability(this.images);
        // console.log('After Checking: ', this.images);
    }

    onChange(): void {
        const selectedAttribute = this.characterForm.get('selectedBonusAttribute')?.value;
        this.characterForm.patchValue({ [selectedAttribute === 'vie' ? 'rapidite' : 'vie']: DEFAULT_ATTRIBUTE_VALUE });
        this.changeAttributeValue(selectedAttribute);
    }

    applyDice(): void {
        const selectedAttribute = this.characterForm.get('selectedDiceAttribute')?.value;
        this.characterForm.patchValue({ selectedD4: selectedAttribute === 'attaque' ? 'defense' : 'attaque' });
    }

    onConfirm(): void {
        if (this.characterForm.valid) {
            this.setCurrentPlayerAttributes();
            // console.log('Current player attributes set', this.currentPlayer);
            this.playerService.validatePlayer(this.currentPlayer);
        } else {
            const errors: string[] = [];
            if (!this.characterForm.get('name')?.value) {
                errors.push('Nom du personnage');
            }
            if (!this.characterForm.get('avatar')?.value) {
                errors.push(' Avatar non disponible');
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
            this.errorService.showError(errorLog);
        }
    }

    private changeAttributeValue(attribute: string): void {
        if (attribute) {
            this.characterForm.patchValue({
                [attribute]: BONUS_ATTRIBUTE_VALUE,
            });
        }
    }
    // TO MODIFY WITH INTERFACE
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private validatePlayerListener = (data: any) => {
        if (data && data.action === 'playerValidated') {
            if (data && data.response.success) {
                this.router.navigate([`/wait/${this.currentPlayer.roomId}`]);
            } else if (data && data.response.error) {
                // laisser le showError?
                const errors: string[] = [];
                errors.push(data.response.error)
                const errorLog: Log = {
                    title: `Le nom choisi n'est pas disponnible.`,
                    errors,
                };
                this.errorService.showError(errorLog);
                setTimeout(() => {
                    this.router.navigate([`/wait/${this.currentPlayer.roomId}`]);
                }, NAME_TAKEN_DELAY);
            }
        }
    };
    // TO MODIFY WITH INTERFACE
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private roomLockedListener = (data: any) => {
        if (data && data.action === 'roomLocked') {
            // this.errorPopupService.showError('Erreur: La partie est verouillé. ');
            // ajouter un popup custom ou modifier errorPopup pour avoir un deuxieme format avec bouton qui te redirige vers home.
        }
    }

      private hasBeenKickedListener = (playerId?: string) => {
            const errors: string[] = [];
            let title: string = '';
            if (playerId && playerId === this.currentPlayer.id) {
                console.log("Receiving kick: ", this.currentPlayer.name)
                this.socketService.emit(SocketEvent.leaveRoom, this.currentPlayer.roomId);
                title = 'Vous allez être redirigé vers le menu.';
                errors.push('Raison: Vous avez été exclu de la partie.');
                setTimeout(() => {
                    this.router.navigate([`/home`]);
                }, KICK_REDIRECT_DELAY);
            } else if (playerId && playerId === 'allPlayers') {
                console.log("Receiving kick all players: ", this.currentPlayer.name)
                this.socketService.emit(SocketEvent.leaveRoom, this.currentPlayer.roomId);
                title = 'Vous allez être redirigé vers le menu.';
                errors.push(`Raison: L'hôte s'est déconnecté de la partie.`);
                setTimeout(() => {
                    this.router.navigate([`/home`]);
                }, KICK_REDIRECT_DELAY);
            }
            const errorLog: Log = {
                title,
                errors,
            };
            this.errorService.showError(errorLog);
    }

    private setCurrentPlayerAttributes() {
        const playerName = this.characterForm.get('name')?.value;
        const avatar = this.characterForm.get('avatar')?.value;
        const attributes = {
            vie: this.characterForm.get('vie')?.value,
            rapidite: this.characterForm.get('rapidite')?.value,
            attaque: this.characterForm.get('attaque')?.value,
            defense: this.characterForm.get('defense')?.value,
        };
        const dice6 = this.characterForm.get('selectedDiceAttribute')?.value === 'attaque' ? DiceOption.ATTACK : DiceOption.DEFENSE;
        const dice4 = dice6 === DiceOption.ATTACK ? DiceOption.DEFENSE : DiceOption.ATTACK;
        this.currentPlayer.name = playerName;
        this.currentPlayer.avatar = avatar;
        this.currentPlayer.attributes = {
            ...this.currentPlayer.attributes,
            health: attributes.vie,
            speed: attributes.rapidite,
            attack: attributes.attaque,
            defense: attributes.defense,
            d6: dice6,
            d4: dice4,
        };
    }

    private setImageAvatar(index: number = 0): void {
        if (this.images[this.currentImg].ownerId === '' && this.images[this.currentImg].isTaken === false && this.currentPlayer.id) {
            this.images[this.currentImg].ownerId = this.currentPlayer.id;
            this.characterForm.patchValue({ avatar: this.images[index].link });
            this.currentPlayer.avatar = this.images[this.currentImg].link;
            this.images[this.currentImg].isTaken = true;

            // console.log('Changing avatar', this.currentPlayer.id, this.currentPlayer.avatar);
            this.playerService.updateAvatar(this.currentPlayer);
            // console.log('Avatar Changed', this.images);
        } else if (this.images[this.currentImg].ownerId !== this.currentPlayer.id && this.images[this.currentImg].isTaken === true) {
            // console.log('Avatar already taken by another player:', this.images[index].link);
            this.characterForm.patchValue({ avatar: '' });
            this.currentPlayer.avatar = '';
            // console.log('Annuling avatar', this.currentPlayer.id, this.currentPlayer.avatar);
            this.playerService.updateAvatar(this.currentPlayer);
        }
    }
}
