import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, inject, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { VisualBoardTile } from '@app/interfaces/interfaces';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { ClickEventService } from '@app/services/click-event/click-event.service';
import { ImageService } from '@app/services/image/image.service';
import {
    ClickType,
    ITEM_TYPE_DESCRIPTIONS,
    ITEM_TYPE_TITLE,
    ItemType,
    MouseButton,
    TILE_TYPE_DESCRIPTIONS,
    TILE_TYPE_TITLE,
    TileType,
} from '@common/constants';
import { Observable, Subscription } from 'rxjs';

@Component({
    selector: 'app-board-tile',
    imports: [CommonModule],
    templateUrl: './board-tile.component.html',
    styleUrl: './board-tile.component.scss',
    standalone: true,
})
export class BoardTileComponent implements OnInit, OnDestroy {
    @ViewChild('itemImageElem', { static: false }) itemImageElem!: ElementRef<HTMLImageElement>;

    @Input() tile$: Observable<VisualBoardTile>;
    @Input() x: number;
    @Input() y: number;
    @Input() tileVisualSize: [string, string];
    @Input() isEditMode: boolean;

    @Output() clickEvent = new EventEmitter<TileClickEvent>();
    tileSubscription: Subscription;

    isBeingDragged: boolean;
    itemDescription: string;
    itemTitle: string;
    hoveredItemId: number | null;
    currentItem: ItemType;
    isHighlighted: boolean;
    isPath: boolean;
    isAction: boolean;

    hoveredTileId: number | null;
    currentTile: TileType;
    rightClickTile: boolean;
    itemIsPresent: boolean;

    imageStyle: string;
    itemImage: string;
    tileImage: string;
    avatarImage: string;
    private readonly imageService: ImageService;
    private readonly clickEventService: ClickEventService;

    constructor() {
        this.itemImage = '';
        this.tileImage = '';
        this.avatarImage = '';

        this.hoveredItemId = null;
        this.isBeingDragged = false;
        this.itemDescription = '';
        this.itemTitle = '';
        this.imageStyle = '';

        this.rightClickTile = false;
        this.currentTile = TileType.BASE;
        this.hoveredTileId = null;
        this.itemIsPresent = false;

        this.imageService = inject(ImageService);
        this.clickEventService = inject(ClickEventService);
    }

    ngOnInit(): void {
        this.tileSubscription = this.tile$.subscribe((updatedTile: VisualBoardTile) => {
            this.updateType(updatedTile.boardTile.type);
            this.updateItem(updatedTile.boardTile.item);
            this.updateAvatar(updatedTile.avatar);
            this.updateIsHighlighted(updatedTile.isHighlighted);
            this.updateIsPath(updatedTile.isPath);
            this.updateIsAction(updatedTile.isAction);
        });
    }

    ngOnDestroy(): void {
        if (this.tileSubscription) this.tileSubscription.unsubscribe();
    }

    onMouseDown(event: MouseEvent): void {
        if (event.target instanceof HTMLImageElement && event.button !== MouseButton.RIGHT && this.isEditMode) return;
        if (event.button === MouseButton.RIGHT) {
            this.rightClickTile = true;
        }

        event.preventDefault();
        this.clickEventService.pressedMouseButton = event.button;
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.DOWN, { x: this.x, y: this.y }));
    }

    onMouseEnter(): void {
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.ENTER, { x: this.x, y: this.y }));

        this.hoveredItemId = this.currentItem;
        this.hoveredTileId = this.currentTile;
        this.itemTitle = ITEM_TYPE_TITLE[this.currentItem];
        if (this.itemTitle === 'Aucun item') {
            this.itemIsPresent = false;
            this.itemTitle = TILE_TYPE_TITLE[this.currentTile];
            // console.log('ItemTile: tile', this.itemTitle);
            this.itemDescription = TILE_TYPE_DESCRIPTIONS[this.currentTile];
        } else {
            this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.currentItem];
            this.itemIsPresent = true;
        }
    }

    onMouseLeave(): void {
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.LEAVE, { x: this.x, y: this.y }));

        this.hoveredItemId = null;
        this.hoveredTileId = null;
        this.itemDescription = '';
        this.itemTitle = '';
        this.rightClickTile = false;
    }

    onMouseUp(): void {
        this.clickEventService.pressedMouseButton = MouseButton.NONE;
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.UP, { x: this.x, y: this.y }));
    }

    onDragOver(event: DragEvent): void {
        event.preventDefault();
        this.isBeingDragged = true;
    }

    onDrop(event: DragEvent): void {
        event.preventDefault();
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.DROP, { x: this.x, y: this.y }));
        this.isBeingDragged = false;
    }

    onDragStart(event: DragEvent): void {
        const mouseOffset = 20;

        if (event.dataTransfer) {
            event.dataTransfer.setDragImage(this.itemImageElem.nativeElement, mouseOffset, mouseOffset);
            this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.DRAG, { x: this.x, y: this.y }));
        }
    }

    onDragEnd(): void {
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.DRAGEND, { x: this.x, y: this.y }));
    }

    private updateItem(item: ItemType): void {
        this.itemImage = this.imageService.getItemImage(item);
        this.currentItem = item;
    }

    private updateType(type: TileType): void {
        this.tileImage = this.imageService.getTileImage(type);
        this.currentTile = type;
    }

    private updateAvatar(avatar: number | undefined): void {
        this.avatarImage = this.imageService.getAvatarImage(avatar);
    }

    private updateIsHighlighted(isHighlighted: boolean): void {
        this.isHighlighted = isHighlighted;
    }

    private updateIsAction(isAction: boolean): void {
        this.isAction = isAction;
    }

    private updateIsPath(isPath: boolean): void {
        this.isPath = isPath;
    }
}
