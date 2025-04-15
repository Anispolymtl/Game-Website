import { Component, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { BasicAttributes } from '@common/interfaces';

@Component({
    selector: 'app-initial-attributes',
    imports: [],
    templateUrl: './initial-attributes.component.html',
    styleUrl: './initial-attributes.component.scss',
})
export class InitialAttributesComponent {
    @Input() attributes: BasicAttributes[] = [];
    @Input() characterForm: FormGroup = new FormGroup({});

    get selectedD6(): string {
        return this.characterForm.get('selectedDiceAttribute')?.value;
    }

    get selectedD4(): string {
        return this.characterForm.get('selectedD4')?.value;
    }
}
