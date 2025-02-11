import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { BoardComponent } from '@app/components/board/board.component';
import { ItemsContainerComponent } from '@app/components/items-container/items-container.component';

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
}
