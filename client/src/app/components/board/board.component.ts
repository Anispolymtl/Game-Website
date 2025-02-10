import { CommonModule } from '@angular/common';
import { Component, inject, Inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { BoardTileComponent } from '@app/components/board-tile/board-tile.component';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board-service/board.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { BOARD_VISUAL_HEIGHT, BOARD_VISUAL_WIDTH } from '@common/constants';

@Component({
    selector: 'app-board',
    imports: [BoardTileComponent, CommonModule],
    templateUrl: './board.component.html',
    styleUrl: './board.component.scss',
    standalone: true,
})
export class BoardComponent implements OnInit {
    boardVisualHeight = BOARD_VISUAL_HEIGHT;
    boardVisualWidth = BOARD_VISUAL_WIDTH;

    tileVisualHeight: string;
    tileVisualWidth: string;

    boardService = inject(BoardService);

    private handlingService: TileInteractionService;

    constructor(@Inject(Router) private router: Router) {
        if (this.router.url.includes('/edit')) this.handlingService = inject(PaintingToolService);
    }

    ngOnInit() {
        this.tileVisualHeight = `${BOARD_VISUAL_HEIGHT} / ${this.boardService?.height}`;
        this.tileVisualWidth = `${BOARD_VISUAL_WIDTH} / ${this.boardService?.width}`;
    }

    getSizeArray(size: number): number[] {
        return Array.from({ length: size });
    }

    handleClick(clickEvent: TileClickEvent) {
        this.handlingService.handleTileAction(clickEvent);
    }

    preventDefault(event: MouseEvent) {
        event.preventDefault();
    }
}
