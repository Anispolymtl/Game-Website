import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Router } from '@angular/router';
import { BoardService } from '@app/services/board-service/board.service';
import { ValidBoardSizes } from '@common/constants';
import { GameInfo } from '@common/interfaces';

@Component({
    selector: 'app-admin-page-tile',
    standalone: true,
    imports: [],
    templateUrl: './admin-page-tile.component.html',
    styleUrl: './admin-page-tile.component.scss',
})
export class AdminPageTileComponent {
    @Input() game!: GameInfo;
    @Output() visibilityChanged = new EventEmitter<{ id: number; visibility: boolean }>();
    @Output() deletedGame = new EventEmitter<{ id: number }>();

    validBoardSizes = ValidBoardSizes;
    hoveredGameId: number | null = null;

    constructor(
        private router: Router,
        private boardService: BoardService,
    ) {}

    onVisibilityChange(game: GameInfo) {
        this.visibilityChanged.emit({
            id: game.id,
            visibility: !game.visibility,
        });
    }

    onDeletedGame(game: GameInfo) {
        this.deletedGame.emit({
            id: game.id,
        });
    }

    onHover(gameId: number) {
        this.hoveredGameId = gameId;
    }

    onLeave() {
        this.hoveredGameId = null;
    }

    navigateToBoard(game: GameInfo) {
        this.boardService.loadBoard(game);
        this.router.navigate([`/edit/:${game.id}`]);
    }

    getSizeAsString() {
        const size = ValidBoardSizes[this.game.size];
        return `${size[0]} x ${size[1]}`;
    }
}
