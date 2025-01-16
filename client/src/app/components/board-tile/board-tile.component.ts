import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';
import { MOUSE_BUTTON, TILE_TYPE } from 'src/constants';

@Component({
    selector: 'app-board-tile',
    imports: [CommonModule],
    templateUrl: './board-tile.component.html',
    styleUrl: './board-tile.component.scss',
    standalone: true,
})
export class BoardTileComponent {
    @Input() type: TILE_TYPE;
    @Input() x: number;
    @Input() y: number;

    @Output() paintEvent = new EventEmitter<BoardTileComponent>();
    imageService = inject(ImageService);

    image: string;
    static pressedMouseButton = -1;

    ngOnInit() {
        this.updateType(this.type);
    }

    updateType(type: number): void {
        this.type = type;
        this.image = this.imageService.getTileImage(type);
    }

    onMouseDown(event: MouseEvent) {
        event.preventDefault();
        BoardTileComponent.pressedMouseButton = event.button;
        this.paintEvent.emit(this);
    }

    onMouseUp() {
        BoardTileComponent.pressedMouseButton = MOUSE_BUTTON.NONE;
    }

    onMouseEnter(event: MouseEvent) {
        if (BoardTileComponent.pressedMouseButton != MOUSE_BUTTON.NONE) {
            this.paintEvent.emit(this);
        }
    }
}
