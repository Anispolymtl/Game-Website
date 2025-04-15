import { Injectable, inject } from '@angular/core';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardHelperService } from '@app/services/board-helper/board-helper.service';
import { BoardService } from '@app/services/board/board.service';
import { ItemService } from '@app/services/item/item.service';
import { TilePopupService } from '@app/services/tile-popup/tile-popup.service';
import { ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE, TERRAIN_TILES } from '@common/constants';
import { ClickType, ItemType, MouseButton, TileType } from '@common/enums';
import { Coords } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PaintingToolService implements TileInteractionService {
    selectedItem: ItemType;

    private _initDragCoords: Coords | null = null;
    private _tool$: BehaviorSubject<TileType>;
    private _isSwipeEnabled: boolean;

    private readonly boardService: BoardService;
    private readonly itemService: ItemService;
    private readonly helper: BoardHelperService;
    private readonly popupService: TilePopupService;

    constructor() {
        this.boardService = inject(BoardService);
        this.itemService = inject(ItemService);
        this.popupService = inject(TilePopupService);
        this.helper = inject(BoardHelperService);

        this.selectedItem = ItemType.NONE;
        this._isSwipeEnabled = true;
        this._tool$ = new BehaviorSubject<TileType>(TileType.BASE);
    }

    get getToolObservable(): Observable<TileType> {
        return this._tool$.asObservable();
    }

    changeTool(type: TileType): void {
        this._tool$.next(type);
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        if (this.isDragEvent(clickEvent.type)) {
            this.handleObjectPlacement(clickEvent);
        } else {
            this.handleDrawing(clickEvent);
        }
    }

    returnItem(item: ItemType): void {
        if (this._initDragCoords && this.boardService.getTileItem(this._initDragCoords) === item) {
            this.itemService.updateTileItem(this._initDragCoords, ItemType.NONE);
            this._initDragCoords = null;
        }
    }

    private handleObjectPlacement(clickEvent: TileClickEvent): void {
        if (clickEvent.type === ClickType.DROP) {
            this.handleItemDrop(clickEvent.coords);
        } else if (clickEvent.type === ClickType.DRAG) {
            this._initDragCoords = clickEvent.coords;
        } else if (clickEvent.type === ClickType.DRAGEND) {
            this._initDragCoords = null;
        }
    }

    private handleItemDrop(coords: Coords): void {
        if (!this._initDragCoords) {
            this.itemService.updateTileItem(coords, this.selectedItem);
        } else {
            this.itemService.moveItem(this._initDragCoords, coords);
            this._initDragCoords = null;
        }
    }

    private handleDrawing(clickEvent: TileClickEvent): void {
        if (clickEvent.type === ClickType.DOWN) {
            this.handleMouseDown(clickEvent);
        } else if (clickEvent.type === ClickType.ENTER) {
            this.handleSwipe(clickEvent);
        } else if (clickEvent.type === ClickType.UP) {
            this.handleMouseUp();
        } else if (clickEvent.type === ClickType.LEAVE) {
            this.boardService.updateIsPopup(clickEvent.coords, false);
        }
    }

    private updateTile(coords: Coords, tool: TileType): void {
        if (!this.helper.isToolAndTileDoor(coords, tool)) {
            this.updateTileType(coords, tool);
        }
    }

    private isDragEvent(clickType: ClickType): boolean {
        return clickType === ClickType.DROP || clickType === ClickType.DRAG || clickType === ClickType.DRAGEND;
    }

    private handleMouseDown(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT) {
            this.handleLeftDown(clickEvent.coords);
        } else if (clickEvent.button === MouseButton.RIGHT) {
            this.handleRightDown(clickEvent.coords);
        }
    }

    private handleLeftDown(coords: Coords): void {
        if (this.helper.isToolAndTileDoor(coords, this._tool$.value)) {
            this.reverseDoorState(coords);
            this._isSwipeEnabled = false;
        } else {
            this.updateTile(coords, this._tool$.value);
            this._isSwipeEnabled = true;
        }
    }

    private handleRightDown(coords: Coords): void {
        if (this.helper.hasTileObject(coords)) {
            this.itemService.updateTileItem(coords, ItemType.NONE);
            this.boardService.updateIsPopup(coords, false);
            this._isSwipeEnabled = false;
        } else {
            this.updateTile(coords, TileType.BASE);
        }
    }

    private handleSwipe(clickEvent: TileClickEvent): void {
        const item = this.boardService.getTileItem(clickEvent.coords);
        if (this.boardService.getTileItem(clickEvent.coords) !== ItemType.NONE) {
            this.popupService.setPopup(ITEM_TYPE_TITLE[item], ITEM_TYPE_DESCRIPTIONS[item], null);
            this.boardService.updateIsPopup(clickEvent.coords, true);
        }

        if (!this._isSwipeEnabled) return;

        if (clickEvent.button === MouseButton.LEFT) {
            this.updateTile(clickEvent.coords, this._tool$.value);
        } else if (clickEvent.button === MouseButton.RIGHT) {
            this.updateTile(clickEvent.coords, TileType.BASE);
        }
    }

    private handleMouseUp(): void {
        this._isSwipeEnabled = true;
    }

    private updateTileType(coords: Coords, type: TileType): void {
        if (!TERRAIN_TILES.includes(type) && this.boardService.getTileItem(coords) !== ItemType.NONE) {
            this.itemService.updateTileItem(coords, ItemType.NONE);
        }
        this.boardService.updateTileType(coords, type);
    }

    private reverseDoorState(coords: Coords): void {
        const tileType = this.boardService.getTileType(coords);
        const newDoorState = tileType === TileType.DOOR ? TileType.OPENED_DOOR : TileType.DOOR;
        this.updateTileType(coords, newDoorState);
    }
}
