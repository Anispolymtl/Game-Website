import { Component, Input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MAX_LENGTH_NAME } from '@common/constants';

@Component({
    selector: 'app-input-name',
    imports: [ReactiveFormsModule],
    templateUrl: './input-name.component.html',
    styleUrl: './input-name.component.scss',
})
export class InputNameComponent {
    @Input() nameControl!: FormControl;

    nameLength: number;
    constructor() {
        this.nameLength = MAX_LENGTH_NAME;
    }

    preventSpace(event: KeyboardEvent): void {
        if (event.key === ' ') {
            event.preventDefault();
        }
    }
}
