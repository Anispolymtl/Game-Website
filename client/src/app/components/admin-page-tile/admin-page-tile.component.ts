import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BoardService } from '@app/services/board-service/board.service';
import { ImageService } from '@app/services/image-service/image.service';
import { ValidBoardSizes } from '@common/constants';
import { GameInfo } from '@common/interfaces';

@Component({
    selector: 'app-admin-page-tile',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './admin-page-tile.component.html',
    styleUrls: ['./admin-page-tile.component.scss'],
})
export class AdminPageTileComponent {
    @Input() game: GameInfo;
    @Input() showAdminButtons: boolean = true;
    @Input() isSelected: boolean = false;

    @Output() visibilityChanged = new EventEmitter<{ updatedGame: GameInfo }>();
    @Output() deletedGame = new EventEmitter<string>();
    @Output() gameSelected = new EventEmitter<GameInfo>();

    router = inject(Router);
    boardService = inject(BoardService);
    imageService = inject(ImageService);

    validBoardSizes = ValidBoardSizes;
    hoveredGameName: string | null = null;

    onGameSelect(): void {
        this.gameSelected.emit(this.game);
    }

    onVisibilityChange(game: GameInfo) {
        const updatedGame = game;
        updatedGame.visibility = !updatedGame.visibility;
        this.visibilityChanged.emit({
            updatedGame,
        });
    }

    onDeletedGame(id: string | undefined) {
        if (id) this.deletedGame.emit(id);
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
