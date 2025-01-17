import { Injectable, inject } from '@angular/core';
import { BoardTileComponent } from '@app/components/board-tile/board-tile.component';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BehaviorSubject, Observable } from 'rxjs';
import { MOUSE_BUTTON, TILE_TYPE } from 'src/constants';
import { BoardService } from '../board-service/board.service';

@Injectable({
    providedIn: 'root'
})
export class PaintingToolService implements TileInteractionService {

    private tool$ = new BehaviorSubject<TILE_TYPE>(TILE_TYPE.BASE);
    boardService = inject(BoardService);

    constructor() {}

    handleTileAction(coords: [x: number, y: number], button: MOUSE_BUTTON): void {
        if (BoardTileComponent.pressedMouseButton === MOUSE_BUTTON.LEFT)
            this.updateTile(coords, this.tool$.value);
        else if (BoardTileComponent.pressedMouseButton === MOUSE_BUTTON.RIGHT)
            this.updateTile(coords, TILE_TYPE.BASE);
    }

    updateTile(coords: [x: number, y: number], tool: TILE_TYPE) {
        this.boardService.updateBoard(coords, tool);
    }

    changeTool(type: TILE_TYPE) {
        this.tool$.next(type);
    }

    get getToolObservable(): Observable<TILE_TYPE> {
        return this.tool$.asObservable();
    }
}
