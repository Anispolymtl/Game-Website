import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, inject, Input, OnInit, Output, ViewChild } from '@angular/core';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { ImageService } from '@app/services/image-service/image.service';
import { ItemType, MouseButton, TileType } from '@common/constants';
import { BoardTile } from '@common/interfaces';
import { Observable } from 'rxjs';
import { ClickType } from 'src/constants';

@Component({
    selector: 'app-board-tile',
    imports: [CommonModule],
    templateUrl: './board-tile.component.html',
    styleUrl: './board-tile.component.scss',
    standalone: true,
})
export class BoardTileComponent implements OnInit {
    static pressedMouseButton = MouseButton.NONE;

    @ViewChild('itemImageElem', { static: false }) itemImageElem!: ElementRef<HTMLImageElement>;

    @Input() tile$: Observable<BoardTile>;
    @Input() x: number;
    @Input() y: number;
    @Input() tileVisualSize: [string, string];

    @Output() clickEvent = new EventEmitter<TileClickEvent>();
    imageService = inject(ImageService);

    imageStyle = "";
    itemImage: string;
    tileImage: string;

    ngOnInit() {
        this.tile$.subscribe((updatedTile) => {
            this.updateType(updatedTile.type);
            this.updateItem(updatedTile.item);
        });
    }

    updateType(type: TileType): void {
        this.tileImage = this.imageService.getTileImage(type);
    }

    updateItem(item: ItemType) {
        this.itemImage = this.imageService.getItemImage(item);
        this.showImage();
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
    }

    onMouseUp() {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
        this.clickEvent.emit(this.generateClickEvent(ClickType.UP));
    }

    onDragOver(event: DragEvent) {
        event.preventDefault();
    }

    onDrop(event: DragEvent) {
        event.preventDefault();
        this.clickEvent.emit(this.generateClickEvent(ClickType.DROP));
    }

    onDragStart(event: DragEvent) {
        const mouseOffset = 20;

        if (event.dataTransfer) {
            this.hideImage();
            event.dataTransfer.setDragImage(this.itemImageElem.nativeElement, mouseOffset, mouseOffset);
            this.clickEvent.emit(this.generateClickEvent(ClickType.DRAG));
        }
    }

    onDragEnd() {
        this.showImage();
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

    private hideImage() {
        this.imageStyle = "hidden";
    }

    private showImage() {
        this.imageStyle = "";
    }
}
