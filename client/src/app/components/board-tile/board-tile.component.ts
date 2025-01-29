import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { Tile } from '@app/classes/tile';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { ImageService } from '@app/services/image-service/image.service';
import { MouseButton, TileType } from '@common/constants';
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

    @Input() type$: Observable<Tile>;
    @Input() x: number;
    @Input() y: number;
    @Input() tileVisualSize: [string, string];

    @Output() clickEvent = new EventEmitter<TileClickEvent>();
    imageService = inject(ImageService);

    image: string;

    ngOnInit() {
        this.type$.subscribe((updatedTile) => {
            this.updateType(updatedTile.type);
            // this.updateItem(val.item);
        });
    }

    updateType(type: TileType): void {
        this.image = this.imageService.getTileImage(type);
    }

    // updateItem(item: ItemType) {}

    onMouseDown(event: MouseEvent) {
        event.preventDefault();
        BoardTileComponent.pressedMouseButton = event.button;
        this.clickEvent.emit(this.generateClickEvent(ClickType.DOWN));
    }

    onMouseEnter() {
        if (BoardTileComponent.pressedMouseButton !== MouseButton.NONE) {
            this.clickEvent.emit(this.generateClickEvent(ClickType.SWIPE));
        }
    }

    onMouseUp(event: MouseEvent) {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
        this.clickEvent.emit(this.generateClickEvent(ClickType.UP));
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
