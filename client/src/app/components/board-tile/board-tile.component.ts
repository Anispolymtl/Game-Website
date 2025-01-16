import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';

@Component({
    selector: 'app-board-tile',
    imports: [CommonModule],
    templateUrl: './board-tile.component.html',
    styleUrl: './board-tile.component.scss'
})
export class BoardTileComponent {
    @Input() type: number;
    @Input() x: number;
    @Input() y: number;

    @Output() paintEvent = new EventEmitter<BoardTileComponent>();
    imageService = inject(ImageService);

    image: string;
    static isMouseDown = false;

    ngOnInit() {
        this.updateType(this.type);
    }

    updateType(type: number): void {
        this.type = type;
        this.image = this.imageService.getTileImage(type);
    }

    onMouseDown(event: MouseEvent) {
        event.preventDefault();
        BoardTileComponent.isMouseDown = true;
        this.paintEvent.emit(this);
    }

    onMouseUp() {
        BoardTileComponent.isMouseDown = false;
    }

    onMouseEnter() {
        if (BoardTileComponent.isMouseDown) {
            this.paintEvent.emit(this);
        }
    }
}
