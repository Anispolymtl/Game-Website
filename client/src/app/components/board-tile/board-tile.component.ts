import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { Tile } from '@app/classes/tile';
import { ImageService } from '@app/services/image-service/image.service';
import { ItemType, MouseButton, TileType } from '@common/constants';
import { Observable } from 'rxjs';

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

    @Output() clickEvent = new EventEmitter<[[number, number], MouseButton]>();
    imageService = inject(ImageService);

    image: string;

    ngOnInit() {
        this.type$.subscribe((val) => {
            this.updateType(val.type);
            this.updateItem(val.item);
        });
    }

    updateType(type: TileType): void {
        this.image = this.imageService.getTileImage(type);
    }

    updateItem(item: ItemType) {}

    onMouseDown(event: MouseEvent) {
        event.preventDefault();
        BoardTileComponent.pressedMouseButton = event.button;
        this.clickEvent.emit([[this.x, this.y], BoardTileComponent.pressedMouseButton]);
    }

    onMouseEnter() {
        if (BoardTileComponent.pressedMouseButton !== MouseButton.NONE) {
            this.clickEvent.emit([[this.x, this.y], BoardTileComponent.pressedMouseButton]);
        }
    }
}
