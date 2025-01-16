import { Injectable, inject } from '@angular/core';
import { BoardTileComponent } from '@app/components/board-tile/board-tile.component';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { MOUSE_BUTTON, TILE_TYPE } from 'src/constants';
import { BoardService } from '../board-service/board.service';

@Injectable({
    providedIn: 'root'
})
export class PaintingToolService implements TileInteractionService {

    private tool: TILE_TYPE = TILE_TYPE.BASE;
    boardService = inject(BoardService);

    constructor() {}

    handleTileAction(tile: BoardTileComponent): void {
        if (BoardTileComponent.pressedMouseButton === MOUSE_BUTTON.LEFT)
            this.updateTile(this.tool, tile);
        else if (BoardTileComponent.pressedMouseButton === MOUSE_BUTTON.RIGHT)
            this.updateTile(TILE_TYPE.BASE, tile);
    }

    updateTile(tool: TILE_TYPE, tile: BoardTileComponent) {
        tile.updateType(tool);
        this.boardService.updateBoard(tile.x, tile.y, this.tool);
    }

    changeTool(type: TILE_TYPE) {
        this.tool = type;
    }
}
