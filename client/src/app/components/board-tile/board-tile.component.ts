import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, inject, Input, OnDestroy, OnInit, Output, signal, ViewChild, WritableSignal } from '@angular/core';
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
    tileSubscription: Subscription;

    isBeingDragged: boolean;
    itemDescription: string;
    itemTitle: string;
    hoveredItemId: number | null;
    currentItem: ItemType;

    imageStyle: string;
    itemImage: WritableSignal<string>;
    tileImage: WritableSignal<string>;
    private readonly imageService = inject(ImageService);

    constructor() {
        this.itemImage = signal('');
        this.tileImage = signal('');

        this.hoveredItemId = null;
        this.isBeingDragged = false;
        this.itemDescription = '';
        this.itemTitle = '';
        this.imageStyle = '';
    }

    @HostListener('document:mouseleave')
    onMouseLeaveDocument(): void {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
    }

    @HostListener('document:mouseup')
    onMouseUpDocument(): void {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
    }

    ngOnInit(): void {
        this.tileSubscription = this.tile$.subscribe((updatedTile) => {
            this.updateType(updatedTile.type);
            this.updateItem(updatedTile.item);
        });
    }

    ngOnDestroy(): void {
        if (this.tileSubscription) this.tileSubscription.unsubscribe();
    }

    onMouseDown(event: MouseEvent): void {
        if (event.target instanceof HTMLImageElement && event.button !== MouseButton.RIGHT) return;

        event.preventDefault();
        BoardTileComponent.pressedMouseButton = event.button;
        this.clickEvent.emit(this.generateClickEvent(ClickType.DOWN));
    }

    onMouseEnter(): void {
        if (BoardTileComponent.pressedMouseButton !== MouseButton.NONE) {
            this.clickEvent.emit(this.generateClickEvent(ClickType.SWIPE));
        }
        this.hoveredItemId = this.currentItem;
        this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.currentItem];
        this.itemTitle = ITEM_TYPE_TITLE[this.currentItem];
    }

    onMouseLeave(): void {
        this.hoveredItemId = null;
        this.itemDescription = '';
        this.itemTitle = '';
    }

    onMouseUp(): void {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
        this.clickEvent.emit(this.generateClickEvent(ClickType.UP));
    }

    onDragOver(event: DragEvent): void {
        event.preventDefault();
        this.isBeingDragged = true;
    }

    onDrop(event: DragEvent): void {
        event.preventDefault();
        this.clickEvent.emit(this.generateClickEvent(ClickType.DROP));
        this.isBeingDragged = false;
    }

    onDragStart(event: DragEvent): void {
        const mouseOffset = 20;

        if (event.dataTransfer) {
            event.dataTransfer.setDragImage(this.itemImageElem.nativeElement, mouseOffset, mouseOffset);
            this.clickEvent.emit(this.generateClickEvent(ClickType.DRAG));
        }
    }

    onDragEnd(): void {
        this.clickEvent.emit(this.generateClickEvent(ClickType.DRAGEND));
    }

    private generateClickEvent(clickType: ClickType): TileClickEvent {
        const clickEvent: TileClickEvent = {
            coords: { x: this.x, y: this.y },
            button: BoardTileComponent.pressedMouseButton,
            type: clickType,
        };
        return clickEvent;
    }

    private updateItem(item: ItemType): void {
        this.itemImage.set(this.imageService.getItemImage(item));
        this.currentItem = item;
    }
    private updateType(type: TileType): void {
        this.tileImage.set(this.imageService.getTileImage(type));
    }
}
