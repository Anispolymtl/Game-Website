import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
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
    @Input() game: GameInfo;
    @Output() visibilityChanged = new EventEmitter<{ updatedGame: GameInfo; name: string; visibility: boolean }>();
    @Output() deletedGame = new EventEmitter<{ game: GameInfo; name: string }>();

    router = inject(Router);
    boardService = inject(BoardService);

    validBoardSizes = ValidBoardSizes;
    hoveredGameName: string | null = null;

    onVisibilityChange(game: GameInfo) {
        const updatedGame = game;
        updatedGame.visibility = !updatedGame.visibility;
        this.visibilityChanged.emit({
            updatedGame,
            name: game.name,
            visibility: !game.visibility,
        });
    }

    onDeletedGame(game: GameInfo) {
        this.deletedGame.emit({
            game,
            name: game.name,
        });
    }

    onHover(gameName: string) {
        this.hoveredGameName = gameName;
    }

    onLeave() {
        this.hoveredGameName = null;
    }

    navigateToBoard(game: GameInfo) {
        this.boardService.loadBoard(game);
        this.router.navigate(['/edit']);
    }

    getSizeAsString() {
        const size = ValidBoardSizes[this.game.size];
        return `${size[0]} x ${size[1]}`;
    }
}
