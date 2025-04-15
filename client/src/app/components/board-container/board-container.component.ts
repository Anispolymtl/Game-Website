import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BoardComponent } from '@app/components/board/board.component';
import { ItemsContainerComponent } from '@app/components/items-container/items-container.component';
import { ClickEventService } from '@app/services/click-event/click-event.service';
import { MouseButton } from '@common/enums';

@Component({
    selector: 'app-board-container',
    imports: [ItemsContainerComponent, BoardComponent],
    templateUrl: './board-container.component.html',
    styleUrl: './board-container.component.scss',
})
export class BoardContainerComponent {
    isEditMode: boolean;
    mouseButton = MouseButton;

    readonly clickEventService: ClickEventService;
    private readonly router: Router;

    constructor() {
        this.router = inject(Router);
        this.isEditMode = this.router.url.includes('/edit');
        this.clickEventService = inject(ClickEventService);
    }
}
