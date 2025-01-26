import { Component } from '@angular/core';
import { BoardComponent } from '@app/components/board/board.component';
import { EditingToolboxComponent } from '@app/components/editing-toolbox/editing-toolbox.component';
import { SaveFormComponent } from '../../components/save-form/save-form/save-form.component';

@Component({
    selector: 'app-editing-page',
    imports: [EditingToolboxComponent, BoardComponent, SaveFormComponent],
    templateUrl: './editing-page.component.html',
    styleUrl: './editing-page.component.scss',
})
export class EditingPageComponent {}
