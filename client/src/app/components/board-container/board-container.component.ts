import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { ItemsContainerComponent } from "../items-container/items-container.component";
import { BoardComponent } from "../board/board.component";
import { MouseButton } from '@common/constants';
import { BoardTileComponent } from '../board-tile/board-tile.component';

@Component({
    selector: 'app-board-container',
    imports: [ItemsContainerComponent, BoardComponent],
    templateUrl: './board-container.component.html',
    styleUrl: './board-container.component.scss'
})
export class BoardContainerComponent {
    readonly isEditMode: boolean;

    constructor(private router: Router) {
        this.isEditMode = this.router.url.includes('/edit');
    }

    // REVIEW THIS LOGIC SO NO NEED TO IMPORT BoardTileComponent!!!
    onMouseLeave() {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
    }

    onMouseUp() {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
    }
}
