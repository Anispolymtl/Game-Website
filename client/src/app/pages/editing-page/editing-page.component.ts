import { Component } from '@angular/core';
import { BoardComponent } from '@app/components/board/board.component';
import { EditingToolboxComponent } from '@app/components/editing-toolbox/editing-toolbox.component';

@Component({
	selector: 'app-editing-page',
	imports: [
		EditingToolboxComponent,
		BoardComponent,
	],
	templateUrl: './editing-page.component.html',
	styleUrl: './editing-page.component.scss',
})
export class EditingPageComponent {

}
