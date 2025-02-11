import { inject, Injectable } from '@angular/core';
import { BoardHelperService } from '@app/services/board-helper/board-helper.service';
<<<<<<< HEAD:client/src/app/services/item-service/item.service.ts
import { BoardService } from '@app/services/board-service/board.service';
=======
import { BoardService } from '@app/services/board/board.service';
>>>>>>> dev:client/src/app/services/item/item.service.ts
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { ItemType, TERRAIN_TILES } from '@common/constants';
import { Coords } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class ItemService {
    private readonly helper: BoardHelperService;
    private readonly boardService: BoardService;
    private readonly itemStateService: ItemStateService;

    constructor() {
        this.helper = inject(BoardHelperService);
        this.boardService = inject(BoardService);
        this.itemStateService = inject(ItemStateService);
    }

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
