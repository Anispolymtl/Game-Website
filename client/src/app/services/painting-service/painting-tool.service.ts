import { Injectable, inject } from '@angular/core';
import { Coords } from '@app/interfaces/coords';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board-service/board.service';
import { ItemType, MouseButton, TileType } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';
import { ClickType } from 'src/constants';

@Injectable({
    providedIn: 'root',
})
export class PaintingToolService implements TileInteractionService {
    boardService = inject(BoardService);

    selectedItem = ItemType.NONE;
    initDragCoords: Coords | null = null;

    private tool$ = new BehaviorSubject<TileType>(TileType.BASE);

    private isSwipeEnabled = true;

    get getToolObservable(): Observable<TileType> {
        return this.tool$.asObservable();
    }

    changeTool(type: TileType) {
        this.tool$.next(type);
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        if (this.isDragEvent(clickEvent.type))
            this.handleObjectPlacement(clickEvent);
        else
            this.handleDrawing(clickEvent);
    }

    private handleObjectPlacement(clickEvent: TileClickEvent) {
        if (clickEvent.type === ClickType.DROP)
            this.handleItemDrop(clickEvent.coords);
        else if (clickEvent.type === ClickType.DRAG)
            this.initDragCoords = clickEvent.coords;
        else if (clickEvent.type === ClickType.DRAG_END)
            this.initDragCoords = null;
    }

    private handleItemDrop(coords: Coords) {
        if (!this.initDragCoords)
            this.boardService.updateTileItem(coords, this.selectedItem);
        else {
            const item = this.boardService.getTileItem(this.initDragCoords);
            this.boardService.updateTileItem(this.initDragCoords, ItemType.NONE);
            this.boardService.updateTileItem(coords, item);
            this.initDragCoords = null;
        }
    }

    private handleDrawing(clickEvent: TileClickEvent): void {
        if (clickEvent.type === ClickType.DOWN)
            this.handleMouseDown(clickEvent);
        else if (clickEvent.type === ClickType.SWIPE)
            this.handleSwipe(clickEvent);
        else if (clickEvent.type === ClickType.UP)
            this.handleMouseUp();
    }

    private updateTile(coords: Coords, tool: TileType) {
        if (!this.isToolAndTileDoor(coords, tool))
            this.boardService.updateTileType(coords, tool);
    }

    private isDragEvent(clicktype: ClickType): boolean {
        return clicktype === ClickType.DROP ||
            clicktype === ClickType.DRAG ||
            clicktype === ClickType.DRAG_END;
    }

    private handleMouseDown(clickEvent: TileClickEvent) {
        if (clickEvent.button === MouseButton.LEFT)
            this.handleLeftDown(clickEvent.coords);
        else if (clickEvent.button === MouseButton.RIGHT)
            this.handleRightDown(clickEvent.coords);
    }

    private handleLeftDown(coords: Coords) {
        if (this.isToolAndTileDoor(coords, this.tool$.value)) {
            this.boardService.reverseDoorState(coords);
            this.isSwipeEnabled = false;
        } else {
            this.updateTile(coords, this.tool$.value);
            this.isSwipeEnabled = true;
        }
    }

    private handleRightDown(coords: Coords) {
        if (this.boardService.hasTileObject(coords)) {
            this.boardService.updateTileItem(coords, ItemType.NONE);
            this.isSwipeEnabled = false;
        } else
            this.updateTile(coords, TileType.BASE)
    }

    private isToolAndTileDoor(coords: Coords, tool: TileType) {
        return tool === TileType.DOOR && this.boardService.isTileDoor(coords);
    }

    private handleSwipe(clickEvent: TileClickEvent) {
        if (!this.isSwipeEnabled) return;

        if (clickEvent.button === MouseButton.LEFT) this.updateTile(clickEvent.coords, this.tool$.value);
        else if (clickEvent.button === MouseButton.RIGHT) this.updateTile(clickEvent.coords, TileType.BASE);
    }

    private handleMouseUp() {
        this.isSwipeEnabled = true;
    }
}
