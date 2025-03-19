import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, inject, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { VisualBoardTile } from '@app/interfaces/interfaces';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { ClickEventService } from '@app/services/click-event/click-event.service';
import { ImageService } from '@app/services/image/image.service';
import {
    ClickType,
    ItemType,
    MouseButton,
    TileType
} from '@common/constants';
import { Observable, Subscription } from 'rxjs';
import { TilePopupComponent } from "../tile-popup/tile-popup.component";

@Component({
    selector: 'app-board-tile',
    imports: [CommonModule, TilePopupComponent],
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

    isPopup: boolean;
    isBeingDragged: boolean;
    isHighlighted: boolean;
    isPath: boolean;
    isAction: boolean;

    imageStyle: string;
    itemImage: string;
    tileImage: string;
    avatarImage: string;
    private readonly imageService: ImageService;
    private readonly clickEventService: ClickEventService;

    constructor() {
        this.isPopup = false;
        this.itemImage = '';
        this.tileImage = '';
        this.avatarImage = '';

        this.isBeingDragged = false;
        this.imageStyle = '';

        this.imageService = inject(ImageService);
        this.clickEventService = inject(ClickEventService);
    }

    ngOnInit(): void {
        this.tileSubscription = this.tile$.subscribe((updatedTile: VisualBoardTile) => {
            this.isPopup = updatedTile.isPopup;
            console.log(`updating popup at x:${this.x} y:${this.y} to ${updatedTile.isPopup}`);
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

        event.preventDefault();
        this.clickEventService.pressedMouseButton = event.button;
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.DOWN, { x: this.x, y: this.y }));
    }

    onMouseEnter(): void {
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.ENTER, { x: this.x, y: this.y }));
    }

    onMouseLeave(): void {
        this.clickEvent.emit(this.clickEventService.generateClickEvent(ClickType.LEAVE, { x: this.x, y: this.y }));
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
    }

    private updateType(type: TileType): void {
        this.tileImage = this.imageService.getTileImage(type);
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
