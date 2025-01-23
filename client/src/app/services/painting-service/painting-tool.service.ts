import { Injectable, inject } from '@angular/core';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BehaviorSubject, Observable } from 'rxjs';
import { MouseButton, TileType } from '@common/constants';
import { BoardService } from '../board-service/board.service';

@Injectable({
    providedIn: 'root'
})
export class PaintingToolService implements TileInteractionService {

    private tool$ = new BehaviorSubject<TileType>(TileType.BASE);
    boardService = inject(BoardService);

    constructor() {}

    handleTileAction(coords: [x: number, y: number], button: MouseButton): void {
        if (button === MouseButton.LEFT)
            this.updateTile(coords, this.tool$.value);
        else if (button === MouseButton.RIGHT)
            this.updateTile(coords, TileType.BASE);
    }

    updateTile(coords: [x: number, y: number], tool: TileType) {
        this.boardService.updateBoard(coords, tool);
    }

    changeTool(type: TileType) {
        this.tool$.next(type);
    }

    get getToolObservable(): Observable<TileType> {
        return this.tool$.asObservable();
    }
}
