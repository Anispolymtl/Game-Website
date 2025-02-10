import { inject, Injectable } from '@angular/core';
import { ItemType, TERRAIN_TILES } from '@common/constants';
import { Coords } from '@common/interfaces';
import { BoardService } from '../board-service/board.service';
import { HelperService } from '../helper-service/helper.service';
import { ItemStateService } from '../item-state/item-state.service';

@Injectable({
    providedIn: 'root'
})
export class ItemService {
    private readonly helper = inject(HelperService);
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
