import { inject, Injectable } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';
import { BoardHelperService } from '@app/services/board-helper-service/board-board-helper.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { ItemType, TERRAIN_TILES } from '@common/constants';
import { Coords } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class ItemService {
    private readonly helper = inject(BoardHelperService);
    private readonly boardService = inject(BoardService);
    private readonly itemStateService = inject(ItemStateService);

    updateTileItem(coords: Coords, item: ItemType) {
        if (!this.itemStateService.isItemAtCap(item) && TERRAIN_TILES.includes(this.boardService.getTileType(coords))) {
            const itemAtCoords = this.boardService.getTileItem(coords);
            this.itemStateService.updateItemsState(itemAtCoords, item);
            this.boardService.updateTileItem(coords, item);
        }
    }

    moveItem(initCoords: Coords, finalCoords: Coords) {
        const item = this.boardService.getTileItem(initCoords);
        if (this.helper.isItemMoveValid(finalCoords)) {
            this.updateTileItem(initCoords, ItemType.NONE);
            this.updateTileItem(finalCoords, item);
        }
    }
}
