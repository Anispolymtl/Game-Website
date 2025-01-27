import { Injectable, inject } from '@angular/core';
import { Coords } from '@app/interfaces/coords';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board-service/board.service';
import { MouseButton, TileType } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';
import { ClickType } from 'src/constants';

@Injectable({
    providedIn: 'root',
})
export class PaintingToolService implements TileInteractionService {
    boardService = inject(BoardService);

    private tool$ = new BehaviorSubject<TileType>(TileType.BASE);

    private isSwipeEnabled = true;

    get getToolObservable(): Observable<TileType> {
        return this.tool$.asObservable();
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        const tileType = this.boardService.getTileType(clickEvent.coords);

        if (clickEvent.type === ClickType.CLICK) {
            if (clickEvent.button === MouseButton.LEFT && this.tool$.value === TileType.DOOR) {
                if (tileType === TileType.DOOR) {
                    this.updateTile(clickEvent.coords, TileType.OPENED_DOOR);
                    this.isSwipeEnabled = false;
                    return;
                } else if (tileType === TileType.OPENED_DOOR) {
                    this.updateTile(clickEvent.coords, TileType.DOOR);
                    this.isSwipeEnabled = false;
                    return;
                } else {
                    this.isSwipeEnabled = true;
                }
            } else {
                this.isSwipeEnabled = true;
            }
        }

        if (
            !this.isSameToolTile(tileType, clickEvent.button) &&
            (clickEvent.type === ClickType.CLICK || (clickEvent.type === ClickType.SWIPE && this.isSwipeEnabled))
        ) {
            if (clickEvent.button === MouseButton.LEFT) this.updateTile(clickEvent.coords, this.tool$.value);
            else if (clickEvent.button === MouseButton.RIGHT) this.updateTile(clickEvent.coords, TileType.BASE);
        }
    }

    isSameToolTile(tileType: TileType, button: MouseButton): boolean {
        if (button === MouseButton.RIGHT) return tileType === TileType.BASE;

        const toolType = this.tool$.value;
        if (tileType !== TileType.OPENED_DOOR) return toolType === tileType;
        else {
            return toolType === TileType.DOOR;
        }
    }

    updateTile(coords: Coords, tool: TileType) {
        this.boardService.updateBoard(coords, tool);
    }

    changeTool(type: TileType) {
        this.tool$.next(type);
    }
}
