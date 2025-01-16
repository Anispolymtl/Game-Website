import { Component, inject } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { MOUSE_BUTTON } from 'src/constants';
import { BoardTileComponent } from '../board-tile/board-tile.component';


@Component({
    selector: 'app-board',
    imports: [BoardTileComponent],
    templateUrl: './board.component.html',
    styleUrl: './board.component.scss',
    standalone: true,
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
        BoardTileComponent.pressedMouseButton = MOUSE_BUTTON.NONE;
    }

    preventDefault(event: MouseEvent) {
        event.preventDefault();
    }
}
