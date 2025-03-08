import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ChooseAvatarComponent } from '@app/components/choose-avatar/choose-avatar.component';
import { ChooseBonusComponent } from '@app/components/choose-bonus/choose-bonus.component';
import { ErrorAvatarPopupComponent } from '@app/components/error-avatar-popup/error-avatar-popup.component';
import { InitialAttributesComponent } from '@app/components/initial-attributes/initial-attributes.component';
import { InputNameComponent } from '@app/components/input-name/input-name.component';
import { ErrorAvatarPopupService } from '@app/services/error-avatar-popup/error-avatar-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import {
    DEFAULT_ATTAQUE_VALUE,
    DEFAULT_DEFENSE_VALUE,
    DEFAULT_RAPIDITE_VALUE,
    DEFAULT_VIE_VALUE,
    MAX_LENGTH_NAME,
    MIN_LENGTH_NAME,
} from '@common/constants';
import { AvatarImage, Player } from '@common/interfaces';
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
        ErrorAvatarPopupComponent,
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

    private playerListSubscription: Subscription;

    constructor(private fb: FormBuilder, private router: Router, private playerService: PlayerService, private errorAvatarPopupService: ErrorAvatarPopupService) {
        this.currentImg = 0;
        this.images = [
            { index: 0, link: 'assets/avatar1.png', visible: true, isTaken: false, ownerId: '' },
            { index: 1, link: 'assets/avatar2.png', visible: false, isTaken: false, ownerId: '' },
            { index: 2, link: 'assets/avatar3.png', visible: false, isTaken: false, ownerId: '' },
            { index: 3, link: 'assets/avatar4.png', visible: false, isTaken: false, ownerId: '' },
            { index: 4, link: 'assets/avatar5.png', visible: false, isTaken: false, ownerId: '' },
            { index: 5, link: 'assets/avatar6.png', visible: false, isTaken: false, ownerId: '' },
            { index: 6, link: 'assets/avatar7.png', visible: false, isTaken: false, ownerId: '' },
            { index: 7, link: 'assets/avatar8.png', visible: false, isTaken: false, ownerId: '' },
            { index: 8, link: 'assets/avatar9.png', visible: false, isTaken: false, ownerId: '' },
            { index: 9, link: 'assets/avatar10.png', visible: false, isTaken: false, ownerId: '' },
            { index: 10, link: 'assets/avatar11.png', visible: false, isTaken: false, ownerId: '' },
            { index: 11, link: 'assets/avatar12.png', visible: false, isTaken: false, ownerId: '' },
        ];

        this.attributes = [
            { name: 'vie', key: 'vie', description: "description de l'attribut vie" },
            { name: 'rapidite', key: 'rapidite', description: "description de l'attribut rapidité" },
            { name: 'attaque', key: 'attaque', description: "description de l'attribut attaque" },
            { name: 'defense', key: 'defense', description: "description de l'attribut défense" },
        ];
    }

    get nameControl(): FormControl {
        return this.characterForm.get('name') as FormControl;
    }

    ngOnInit(): void {
        if (!this.playerListSubscription) {
            this.playerListSubscription = this.playerService.playerList$.subscribe(() => {
                this.updateAvatarsAvailability();
            });
        }

        this.currentPlayer = this.playerService.getPlayer;
        // console.log('Creation current player Oninit: ', this.currentPlayer);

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
        this.resetAttributes();
        this.setImageAvatar();
    }

    ngOnDestroy(): void {
        if (this.playerListSubscription) {
            this.playerListSubscription.unsubscribe();
        }
    }

    resetAttributes(): void {
        this.characterForm.patchValue({
            vie: DEFAULT_VIE_VALUE,
            rapidite: DEFAULT_RAPIDITE_VALUE,
            attaque: DEFAULT_ATTAQUE_VALUE,
            defense: DEFAULT_DEFENSE_VALUE,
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
        console.log('After Checking: ', this.images);
    }

    onChange(): void {
        const selectedAttribute = this.characterForm.get('selectedBonusAttribute')?.value;
        this.characterForm.patchValue({ [selectedAttribute === 'vie' ? 'rapidite' : 'vie']: 4 });
        this.changeAttributeValue(selectedAttribute);
    }

    applyDice(): void {
        const selectedAttribute = this.characterForm.get('selectedDiceAttribute')?.value;
        this.characterForm.patchValue({ selectedD4: selectedAttribute === 'attaque' ? 'defense' : 'attaque' });
    }

    onConfirm(): void {
        if (this.characterForm.valid) {
            const playerName = this.characterForm.get('name')?.value;
            const avatar = this.characterForm.get('avatar')?.value;
            const attributes = {
                vie: this.characterForm.get('vie')?.value,
                rapidite: this.characterForm.get('rapidite')?.value,
                attaque: this.characterForm.get('attaque')?.value,
                defense: this.characterForm.get('defense')?.value,
            };
            this.playerService.setPlayer(playerName, avatar);
            this.playerService.setAttributes(attributes);
            this.router.navigate(['/wait'], { queryParams: { playerName, avatar } });
        } else {
            let errorMessage = 'Veuillez remplir tous les champs requis :\n';
            if (!this.characterForm.get('name')?.value) {
                errorMessage += ' Nom du personnage\n';
            }
            if (!this.characterForm.get('avatar')?.value) {
                errorMessage += ' Avatar non disponible\n';
            }
            if (!this.characterForm.get('selectedBonusAttribute')?.value) {
                errorMessage += ' Attribut bonus\n';
            }
            if (!this.characterForm.get('selectedDiceAttribute')?.value) {
                errorMessage += ' Dé';
            }
            this.errorAvatarPopupService.showError(errorMessage);
        }
    }

    private changeAttributeValue(attribute: string): void {
        if (attribute) {
            this.characterForm.patchValue({
                [attribute]: 6,
            });

        }
    }

    private setImageAvatar(index: number = 0): void {
        //this.updateAvatarsAvailability();
        if (this.images[this.currentImg].ownerId === '' && this.images[this.currentImg].isTaken === false && this.currentPlayer.id) {
            this.images[this.currentImg].ownerId = this.currentPlayer.id
            this.characterForm.patchValue({ avatar: this.images[index].link });
            this.currentPlayer.avatar = this.images[this.currentImg].link;
            this.images[this.currentImg].isTaken = true;

           // console.log('Changing avatar', this.currentPlayer.id, this.currentPlayer.avatar);
            this.playerService.updateAvatar(this.currentPlayer);
            //console.log('Avatar Changed' , this.images);
        } else if (this.images[this.currentImg].ownerId !== this.currentPlayer.id && this.images[this.currentImg].isTaken === true) {
           // console.log('Avatar already taken by another player:', this.images[index].link);
            this.characterForm.patchValue({ avatar: '' });
            this.currentPlayer.avatar = '';
           // console.log('Annuling avatar', this.currentPlayer.id, this.currentPlayer.avatar);
            this.playerService.updateAvatar(this.currentPlayer);
        } else {
            console.log('ERROR: SETIMAGE ERROR');
        }
    }
}
