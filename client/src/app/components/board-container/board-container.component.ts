import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { BoardTileComponent } from '@app/components/board-tile/board-tile.component';
import { BoardComponent } from '@app/components/board/board.component';
import { ItemsContainerComponent } from '@app/components/items-container/items-container.component';
import { MouseButton } from '@common/constants';

@Component({
    selector: 'app-board-container',
    imports: [ItemsContainerComponent, BoardComponent],
    templateUrl: './board-container.component.html',
    styleUrl: './board-container.component.scss',
})
export class BoardContainerComponent {
    isEditMode: boolean;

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
