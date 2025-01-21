import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';
import { Observable } from 'rxjs';
import { MOUSE_BUTTON, TILE_TYPE } from 'src/constants';

@Component({
    selector: 'app-board-tile',
    imports: [CommonModule],
    templateUrl: './board-tile.component.html',
    styleUrl: './board-tile.component.scss',
    standalone: true,
})
export class BoardTileComponent {
    @Input() type$: Observable<TILE_TYPE>;
    @Input() x: number;
    @Input() y: number;
    @Input() tileVisualSize: [string, string];

    @Output() clickEvent = new EventEmitter<[[number, number], MOUSE_BUTTON]>();
    imageService = inject(ImageService);

    image: string;
    static pressedMouseButton = MOUSE_BUTTON.NONE;

    ngOnInit() {
        this.type$.subscribe((val) =>
            this.updateType(val));
    }

    updateType(type: number): void {
        this.image = this.imageService.getTileImage(type);
    }

    onMouseDown(event: MouseEvent) {
        event.preventDefault();
        BoardTileComponent.pressedMouseButton = event.button;
        this.clickEvent.emit([[this.x, this.y], BoardTileComponent.pressedMouseButton]);
    }

    onMouseUp() {
        BoardTileComponent.pressedMouseButton = MOUSE_BUTTON.NONE;
    }

    onMouseEnter(event: MouseEvent) {
        if (BoardTileComponent.pressedMouseButton != MOUSE_BUTTON.NONE) {
            this.clickEvent.emit([[this.x, this.y], BoardTileComponent.pressedMouseButton]);
        }
    }
}
