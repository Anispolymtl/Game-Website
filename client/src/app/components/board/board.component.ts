import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { MOUSE_BUTTON } from 'src/constants';
import { BoardTileComponent } from '../board-tile/board-tile.component';


@Component({
    selector: 'app-board',
    imports: [BoardTileComponent, CommonModule],
    templateUrl: './board.component.html',
    styleUrl: './board.component.scss',
    standalone: true,
})
export class BoardComponent {
    private handlingService = inject(PaintingToolService);
    boardService = inject(BoardService);

    readonly boardVisualHeight = '45em';
    readonly boardVisualWidth = '45em';

    tileVisualHeight: string;
    tileVisualWidth: string;

    readonly initialBoard = this.boardService.board;

    constructor() {}

    ngOnInit() {
        this.tileVisualHeight = `${this.boardVisualHeight} / ${this.boardService.height}`;
        this.tileVisualWidth = `${this.boardVisualWidth} / ${this.boardService.width}`;
    }

    handlePaint(data: [coords: [x: number, y: number], button: MOUSE_BUTTON]) {
        let [coords, button] = data;
        this.handlingService.handleTileAction(coords, button);
    }

    onMouseLeave() {
        BoardTileComponent.pressedMouseButton = MOUSE_BUTTON.NONE;
    }

    preventDefault(event: MouseEvent) {
        event.preventDefault();
    }
}
