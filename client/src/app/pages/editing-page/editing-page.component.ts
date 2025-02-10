import { Component } from '@angular/core';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { EditingToolboxComponent } from '@app/components/editing-toolbox/editing-toolbox.component';
import { SaveFormComponent } from '@app/components/save-form/save-form/save-form.component';

@Component({
    selector: 'app-editing-page',
    imports: [EditingToolboxComponent, BoardContainerComponent, SaveFormComponent],
    templateUrl: './editing-page.component.html',
    styleUrl: './editing-page.component.scss',
})
export class EditingPageComponent {}
