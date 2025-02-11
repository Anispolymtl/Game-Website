import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
    selector: 'app-choose-bonus',
    imports: [ReactiveFormsModule],
    templateUrl: './choose-bonus.component.html',
    styleUrl: './choose-bonus.component.scss',
})
export class ChooseBonusComponent {
    @Input() form!: FormGroup;
    @Input() controlName!: string;
    @Input() att1!: string;
    @Input() att2!: string;

    @Output() changeEmitted = new EventEmitter<void>();

    onChange(): void {
        this.changeEmitted.emit();
    }
}
