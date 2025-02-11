import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, inject, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { ImageService } from '@app/services/image/image.service';
import { ClickType, ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE, ItemType, MouseButton, TileType } from '@common/constants';
import { BoardTile } from '@common/interfaces';
import { Observable, Subscription } from 'rxjs';

@Component({
    selector: 'app-board-tile',
    imports: [CommonModule],
    templateUrl: './board-tile.component.html',
    styleUrl: './board-tile.component.scss',
    standalone: true,
})
export class BoardTileComponent implements OnInit, OnDestroy {
    static pressedMouseButton = MouseButton.NONE;

    @ViewChild('itemImageElem', { static: false }) itemImageElem!: ElementRef<HTMLImageElement>;

    @Input() tile$: Observable<BoardTile>;
    @Input() x: number;
    @Input() y: number;
    @Input() tileVisualSize: [string, string];

    @Output() clickEvent = new EventEmitter<TileClickEvent>();
    imageService = inject(ImageService);

    tileSubscription: Subscription;

    isBeingDragged = false;
    itemDescription = '';
    itemTitle = '';
    hoveredItemId: number | null = null;
    currentItem: ItemType;

    imageStyle = '';
    itemImage: string;
    tileImage: string;

    @HostListener('document:mouseleave')
    onMouseLeaveDocument() {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
    }

    @HostListener('document:mouseup')
    onMouseUpDocument() {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
    }

    ngOnInit() {
        this.tileSubscription = this.tile$.subscribe((updatedTile) => {
            this.updateType(updatedTile.type);
            this.updateItem(updatedTile.item);
        });
    }

    ngOnDestroy() {
        if (this.tileSubscription) this.tileSubscription.unsubscribe();
    }

    updateType(type: TileType): void {
        this.tileImage = this.imageService.getTileImage(type);
    }

    updateItem(item: ItemType) {
        this.itemImage = this.imageService.getItemImage(item);
        this.currentItem = item;
    }

    onMouseDown(event: MouseEvent) {
        if (event.target instanceof HTMLImageElement && event.button !== MouseButton.RIGHT) return;

        event.preventDefault();
        BoardTileComponent.pressedMouseButton = event.button;
        this.clickEvent.emit(this.generateClickEvent(ClickType.DOWN));
    }

    onMouseEnter() {
        if (BoardTileComponent.pressedMouseButton !== MouseButton.NONE) {
            this.clickEvent.emit(this.generateClickEvent(ClickType.SWIPE));
        }
        this.hoveredItemId = this.currentItem;
        this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.currentItem];
        this.itemTitle = ITEM_TYPE_TITLE[this.currentItem];
    }

    onMouseLeave() {
        this.hoveredItemId = null;
        this.itemDescription = '';
        this.itemTitle = '';
    }

    onMouseUp() {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
        this.clickEvent.emit(this.generateClickEvent(ClickType.UP));
    }

    onDragOver(event: DragEvent) {
        event.preventDefault();
        this.isBeingDragged = true;
    }

    onDrop(event: DragEvent) {
        event.preventDefault();
        this.clickEvent.emit(this.generateClickEvent(ClickType.DROP));
        this.isBeingDragged = false;
    }

    onDragStart(event: DragEvent) {
        const mouseOffset = 20;

        if (event.dataTransfer) {
            event.dataTransfer.setDragImage(this.itemImageElem.nativeElement, mouseOffset, mouseOffset);
            this.clickEvent.emit(this.generateClickEvent(ClickType.DRAG));
        }
    }

    onDragEnd() {
        this.clickEvent.emit(this.generateClickEvent(ClickType.DRAGEND));
    }

    generateClickEvent(clickType: ClickType) {
        const clickEvent: TileClickEvent = {
            coords: { x: this.x, y: this.y },
            button: BoardTileComponent.pressedMouseButton,
            type: clickType,
        };
        return clickEvent;
    }
}
