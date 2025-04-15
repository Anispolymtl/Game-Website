import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
    selector: 'app-choose-bonus',
    imports: [ReactiveFormsModule],
    templateUrl: './choose-bonus.component.html',
    styleUrl: './choose-bonus.component.scss',
})
export class ChooseBonusComponent implements OnInit {
    @Input() form: FormGroup = new FormGroup({});
    @Input() controlName: string = '';
    @Input() att1: string = '';
    @Input() att2: string = '';
    @Input() type: string = '';

    @Output() changeEmitted = new EventEmitter<void>();

    att1Title: string;
    att2Title: string;

    ngOnInit(): void {
        if (this.type === 'dice') {
            this.att1Title = "Dé 6 faces pour l'Attaque";
            this.att2Title = 'Dé 6 faces pour la Défense';
        } else {
            this.att1Title = 'Bonus +2 à la Vie';
            this.att2Title = 'Bonus +2 à la Rapidité';
        }
    }

    onChange(): void {
        this.changeEmitted.emit();
    }
}
