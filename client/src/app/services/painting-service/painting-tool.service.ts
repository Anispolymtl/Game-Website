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
        if (clickEvent.type === ClickType.DOWN)
            this.handleMouseDown(clickEvent);
        else if (clickEvent.type === ClickType.SWIPE)
            this.handleSwipe(clickEvent);
        else if (clickEvent.type === ClickType.UP)
            this.handleMouseUp(clickEvent);
    }

    updateTile(coords: Coords, tool: TileType) {
        if (!this.isToolAndTileDoor(coords, tool))
            this.boardService.updateBoard(coords, tool);
    }
    
    changeTool(type: TileType) {
        this.tool$.next(type);
    }
    
    private handleMouseDown(clickEvent: TileClickEvent) {
        if (clickEvent.button === MouseButton.LEFT)
            this.handleLeftDown(clickEvent);
        else if (clickEvent.button === MouseButton.RIGHT)
            this.updateTile(clickEvent.coords, TileType.BASE);
    }
    
    private handleLeftDown(clickEvent: TileClickEvent) {
        if (this.isToolAndTileDoor(clickEvent.coords, this.tool$.value)) {
            this.reverseDoorState(clickEvent.coords);
            this.isSwipeEnabled = false;
        } else
            this.updateTile(clickEvent.coords, this.tool$.value);
    }
    
    private isToolAndTileDoor(coords: Coords, tool: TileType) {
        const tileType = this.boardService.getTileType(coords);
    
        return tool === TileType.DOOR && this.isTileDoor(tileType);
    }
    
    private handleSwipe(clickEvent: TileClickEvent) {
        if (!this.isSwipeEnabled)
            return;
    
        if (clickEvent.button === MouseButton.LEFT)
            this.updateTile(clickEvent.coords, this.tool$.value);
        else if (clickEvent.button === MouseButton.RIGHT)
            this.updateTile(clickEvent.coords, TileType.BASE);
    }
    
    private handleMouseUp(clickEvent: TileClickEvent) {
        this.isSwipeEnabled = true;
    }
    
    // Check if i should do a check here even if there was a check previously
    private reverseDoorState(coords: Coords) {
        const tileType = this.boardService.getTileType(coords);
        const newDoorState = tileType === TileType.DOOR ? TileType.OPENED_DOOR : TileType.DOOR;
    
        this.boardService.updateBoard(coords, newDoorState);
        this.isSwipeEnabled = false;
    }
    
    private isTileDoor(tile: TileType) {
        return tile === TileType.DOOR || tile === TileType.OPENED_DOOR;
    }
}
