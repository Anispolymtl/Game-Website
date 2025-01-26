import { Injectable, inject } from '@angular/core';
import { Coords } from '@app/interfaces/coords';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { MouseButton, TileType } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';
import { BoardService } from '../board-service/board.service';

@Injectable({
    providedIn: 'root',
})
export class PaintingToolService implements TileInteractionService {
    boardService = inject(BoardService);

    private tool$ = new BehaviorSubject<TileType>(TileType.BASE);

    get getToolObservable(): Observable<TileType> {
        return this.tool$.asObservable();
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT)
            this.updateTile(clickEvent.coords, this.tool$.value);
        else if (clickEvent.button === MouseButton.RIGHT)
            this.updateTile(clickEvent.coords, TileType.BASE);
    }

    updateTile(coords: Coords, tool: TileType) {
        this.boardService.updateBoard(coords, tool);
    }

    changeTool(type: TileType) {
        this.tool$.next(type);
    }
}
