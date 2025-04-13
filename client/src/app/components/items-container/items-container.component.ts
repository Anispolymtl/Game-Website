import { Component, inject } from '@angular/core';
import { ItemTileComponent } from '@app/components/item-tile/item-tile.component';
import { BoardService } from '@app/services/board/board.service';
import { GameMode, ItemType } from '@common/enums';

@Component({
    selector: 'app-items-container',
    imports: [ItemTileComponent],
    templateUrl: './items-container.component.html',
    styleUrl: './items-container.component.scss',
})
export class ItemsContainerComponent {
    private boardService = inject(BoardService);

    isCtf: boolean;
    itemType = ItemType;

    constructor() {
        this.isCtf = this.boardService.gameMode === GameMode.CTF;
    }
}
