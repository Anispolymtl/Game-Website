import { Injectable } from '@angular/core';
import { BoardTileComponent } from '@app/components/board-tile/board-tile.component';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { TILE_TYPE } from 'src/constants';

@Injectable({
    providedIn: 'root'
})
export class PaintingToolService implements TileInteractionService {

    private tool: TILE_TYPE = TILE_TYPE.GRASS;

    constructor() {}

    handleTileAction(tile: BoardTileComponent): void {
        tile.updateType(this.tool);
    }

    changeTool(type: TILE_TYPE) {
        this.tool = type;
    }
}
