import { inject, Injectable } from '@angular/core';
import { BoardService } from '@app/services/board/board.service';
import { TERRAIN_TILES } from '@common/constants';
import { ItemType, TileType } from '@common/enums';
import { Coords } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class BoardHelperService {
    private readonly boardService: BoardService;

    constructor() {
        this.boardService = inject(BoardService);
    }

    isItemMoveValid(coords: Coords): boolean {
        return TERRAIN_TILES.includes(this.boardService.getTileType(coords));
    }

    isToolAndTileDoor(coords: Coords, tool: TileType): boolean {
        return tool === TileType.DOOR && this.isTileDoor(coords);
    }

    hasTileObject(coords: Coords): boolean {
        return this.boardService.getTileItem(coords) !== ItemType.NONE;
    }

    private isTileDoor(coords: Coords): boolean {
        const tile = this.boardService.getTileType(coords);
        return tile === TileType.DOOR || tile === TileType.OPENED_DOOR;
    }
}
