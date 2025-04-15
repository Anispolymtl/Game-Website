import { Component, Input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MAX_NAME_CHARACTERS } from '@common/constants';

@Component({
    selector: 'app-input-name',
    imports: [ReactiveFormsModule],
    templateUrl: './input-name.component.html',
    styleUrl: './input-name.component.scss',
})
export class InputNameComponent {
    @Input() nameControl: FormControl = new FormControl({});

    maxNameLength: number;

    constructor() {
        this.maxNameLength = MAX_NAME_CHARACTERS;
    }

    preventSpace(event: KeyboardEvent): void {
        if (event.key === ' ') {
            event.preventDefault();
        }
    }
}
