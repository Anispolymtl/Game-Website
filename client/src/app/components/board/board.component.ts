import { Component, inject } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { BoardTileComponent } from '../board-tile/board-tile.component';


@Component({
    selector: 'app-board',
    imports: [BoardTileComponent],
    templateUrl: './board.component.html',
    styleUrl: './board.component.scss'
})
export class BoardComponent {
    private handlingService = inject(PaintingToolService);
    private boardService = inject(BoardService);

    readonly initialBoard = this.boardService.getBoard;

    constructor() {}

    handlePaint(tile: BoardTileComponent) {
        this.handlingService.handleTileAction(tile);
    }

    onMouseLeave() {
        BoardTileComponent.isMouseDown = false;
    }
}
