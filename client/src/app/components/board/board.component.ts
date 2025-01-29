import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { BoardTileComponent } from '@app/components/board-tile/board-tile.component';
import { ItemTileComponent } from '@app/components/item-tile/item-tile.component';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board-service/board.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { BOARD_VISUAL_HEIGHT, BOARD_VISUAL_WIDTH, ItemType, MouseButton } from '@common/constants';

@Component({
    selector: 'app-board',
    imports: [BoardTileComponent, CommonModule, ItemTileComponent],
    templateUrl: './board.component.html',
    styleUrl: './board.component.scss',
    standalone: true,
})
export class BoardComponent implements OnInit {
    itemType = ItemType;

    readonly isEditMode: boolean;

    boardVisualHeight = BOARD_VISUAL_HEIGHT;
    boardVisualWidth = BOARD_VISUAL_WIDTH;

    tileVisualHeight: string;
    tileVisualWidth: string;

    boardService = inject(BoardService);

    private handlingService: TileInteractionService;

    constructor(private router: Router) {
        if (this.router.url.includes('/edit')) {
            this.handlingService = inject(PaintingToolService);
            this.isEditMode = true;
        } else {
            this.isEditMode = false;
        }
    }

    ngOnInit() {
        this.tileVisualHeight = `${BOARD_VISUAL_HEIGHT} / ${this.boardService.height}`;
        this.tileVisualWidth = `${BOARD_VISUAL_WIDTH} / ${this.boardService.width}`;
    }

    getSizeArray(size: number): number[] {
        return Array.from({ length: size });
    }

    handleClick(clickEvent: TileClickEvent) {
        this.handlingService.handleTileAction(clickEvent);
    }

    onMouseLeave() {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
    }

    onMouseUp() {
        BoardTileComponent.pressedMouseButton = MouseButton.NONE;
    }

    preventDefault(event: MouseEvent) {
        event.preventDefault();
    }
}
