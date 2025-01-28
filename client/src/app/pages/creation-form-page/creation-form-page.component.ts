import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ChooseAvatarComponent } from '@app/components/choose-avatar/choose-avatar.component';
import { ChooseBonusComponent } from '@app/components/choose-bonus/choose-bonus.component';
import { InitialAttributesComponent } from '@app/components/initial-attributes/initial-attributes.component';
import { InputNameComponent } from '@app/components/input-name/input-name.component';
import { PlayerService } from '@app/services/player.service';

const MAX_LENGHT_NAME = 10;

@Component({
    selector: 'app-creation-form-page',
    imports: [
        RouterLink,
        ReactiveFormsModule,
        FormsModule,
        CommonModule,
        InputNameComponent,
        ChooseAvatarComponent,
        InitialAttributesComponent,
        ChooseBonusComponent,
    ],
    templateUrl: './creation-form-page.component.html',
    styleUrls: ['./creation-form-page.component.scss'],
})
export class CreationFormPageComponent implements OnInit {
    characterForm: FormGroup;
    currentImg = 0;
    images = [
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

    attributes = [
        { name: 'Vie', key: 'vie', description: "description de l'attribut vie" },
        { name: 'Rapidité', key: 'rapidite', description: "description de l'attribut rapidité" },
        { name: 'Attaque', key: 'attaque', description: "description de l'attribut attaque" },
        { name: 'Défense', key: 'defense', description: "description de l'attribut défense" },
    ];

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private playerService: PlayerService,
    ) {}

    get nameControl(): FormControl {
        return this.characterForm.get('name') as FormControl;
    }

    ngOnInit(): void {
        const attributes = this.playerService.getAttributes();
        this.characterForm = this.fb.group({
            name: ['', [Validators.required, Validators.maxLength(MAX_LENGHT_NAME)]],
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
    }

    setImageAvatar(index: number = 0): void {
        if (this.images[index].isTaken === false) {
            this.characterForm.patchValue({ avatar: this.images[index].link });
        }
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

    // iterateOnFormValues() {
    //     Object.keys(this.characterForm.controls).forEach((key) => {
    //         console.log('clé:', key, 'value', this.characterForm.value[key]);
    //     });
    // }

    changeAttributeValue(attribute: string, value: number) {
        if (attribute) {
            const currentValue = this.characterForm.value[attribute];
            this.characterForm.patchValue({
                [attribute]: currentValue + value,
            });
        }
    }

    onChange() {
        const selectedAttribute = this.characterForm.get('selectedBonusAttribute')?.value;
        if (selectedAttribute === 'vie') {
            this.characterForm.patchValue({ rapidite: 4 });
        } else {
            this.characterForm.patchValue({ vie: 4 });
        }
        this.changeAttributeValue(selectedAttribute, 2);
    }

    applyDice() {
        const selectedAttribute = this.characterForm.get('selectedDiceAttribute')?.value;
        if (selectedAttribute === 'attaque') {
            this.characterForm.patchValue({ selectedD4: 'defense' });
        } else {
            this.characterForm.patchValue({ selectedD4: 'attaque' });
        }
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
        }
    }
}
