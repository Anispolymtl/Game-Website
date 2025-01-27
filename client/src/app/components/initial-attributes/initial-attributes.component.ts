import { Component, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
    selector: 'app-initial-attributes',
    imports: [],
    templateUrl: './initial-attributes.component.html',
    styleUrl: './initial-attributes.component.scss',
})
export class InitialAttributesComponent {
    @Input() attributes: { name: string; key: string; description: string }[] = [];
    @Input() characterForm: FormGroup;
}
