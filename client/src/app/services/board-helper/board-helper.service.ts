import { inject, Injectable } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';
import { ItemType, TERRAIN_TILES, TileType } from '@common/constants';
import { BoardTile, Coords } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class BoardHelperService {
    private readonly boardService: BoardService;

    constructor() {
        this.boardService = inject(BoardService);
    }

    isBoardEmpty(board: BoardTile[][]): boolean {
        return board.length === 1 && board[0].length === 0;
    }

    isItemMoveValid(coords: Coords): boolean {
        return TERRAIN_TILES.includes(this.boardService.getTileType(coords));
    }

    isToolAndTileDoor(coords: Coords, tool: TileType): boolean {
        return tool === TileType.DOOR && this.isTileDoor(coords);
    }

    isTileDoor(coords: Coords): boolean {
        const tile = this.boardService.getTileType(coords);
        return tile === TileType.DOOR || tile === TileType.OPENED_DOOR;
    }

    hasTileObject(coords: Coords): boolean {
        return this.boardService.getTileItem(coords) !== ItemType.NONE;
    }
}
