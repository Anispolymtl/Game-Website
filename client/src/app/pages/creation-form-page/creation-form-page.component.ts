import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ChooseAvatarComponent } from '@app/components/choose-avatar/choose-avatar.component';
import { ChooseBonusComponent } from '@app/components/choose-bonus/choose-bonus.component';
import { ErrorPopupComponent } from '@app/components/error-popup/error-popup.component';
import { InitialAttributesComponent } from '@app/components/initial-attributes/initial-attributes.component';
import { InputNameComponent } from '@app/components/input-name/input-name.component';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { Log } from '@common/interfaces';
import {
    DEFAULT_ATTAQUE_VALUE,
    DEFAULT_DEFENSE_VALUE,
    DEFAULT_RAPIDITE_VALUE,
    DEFAULT_VIE_VALUE,
    MAX_LENGTH_NAME,
    MIN_LENGTH_NAME,
} from '@common/constants';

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
export class CreationFormPageComponent implements OnInit {
    characterForm: FormGroup;
    currentImg: number;
    images: { index: number; link: string; visible: boolean; isTaken: boolean }[];
    attributes: { name: string; key: string; description: string }[];
    private readonly router = inject(Router);
    private fb: FormBuilder;
    private playerService = inject(PlayerService);
    private errorPopupService = inject(ErrorPopupService);

    constructor() {
        this.currentImg = 0;
        this.images = [
            { index: 0, link: 'assets/avatar1.png', visible: true, isTaken: false },
            { index: 1, link: 'assets/avatar2.png', visible: false, isTaken: false },
            { index: 2, link: 'assets/avatar3.png', visible: false, isTaken: false },
            { index: 3, link: 'assets/avatar4.png', visible: false, isTaken: false },
            { index: 4, link: 'assets/avatar5.png', visible: false, isTaken: false },
            { index: 5, link: 'assets/avatar6.png', visible: false, isTaken: false },
            { index: 6, link: 'assets/avatar7.png', visible: false, isTaken: false },
            { index: 7, link: 'assets/avatar8.png', visible: false, isTaken: false },
            { index: 8, link: 'assets/avatar9.png', visible: false, isTaken: false },
            { index: 9, link: 'assets/avatar10.png', visible: false, isTaken: false },
            { index: 10, link: 'assets/avatar11.png', visible: false, isTaken: false },
            { index: 11, link: 'assets/avatar12.png', visible: false, isTaken: false },
        ];

        this.attributes = [
            { name: 'vie', key: 'vie', description: "description de l'attribut vie" },
            { name: 'rapidite', key: 'rapidite', description: "description de l'attribut rapidité" },
            { name: 'attaque', key: 'attaque', description: "description de l'attribut attaque" },
            { name: 'defense', key: 'defense', description: "description de l'attribut défense" },
        ];
        this.fb = inject(FormBuilder);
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
        this.setImageAvatar();
        this.resetAttributes();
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

    onChange(): void {
        const selectedAttribute = this.characterForm.get('selectedBonusAttribute')?.value;
        this.characterForm.patchValue({ [selectedAttribute === 'vie' ? 'rapidite' : 'vie']: 4 });
        this.changeAttributeValue(selectedAttribute, 2);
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
            const errors: string[] = [];
            if (!this.characterForm.get('name')?.value) {
                errors.push('Nom du personnage');
            }
            if (!this.characterForm.get('avatar')?.value) {
                errors.push('Avatar');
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
            this.errorPopupService.showError(errorLog);
        }
    }

    private changeAttributeValue(attribute: string, value: number): void {
        if (attribute) {
            const currentValue = this.characterForm.value[attribute];
            this.characterForm.patchValue({
                [attribute]: currentValue + value,
            });
        }
    }

    private setImageAvatar(index: number = 0): void {
        if (this.images[index].isTaken === false) {
            this.characterForm.patchValue({ avatar: this.images[index].link });
        }
    }
}
