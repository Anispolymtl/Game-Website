import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BoardService } from '@app/services/board/board.service';
import { ImageService } from '@app/services/image/image.service';
import { ValidBoardSizes } from '@common/constants';
import { GameInfo } from '@common/interfaces';

@Component({
    selector: 'app-game-info-tile',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './game-info-tile.component.html',
    styleUrl: './game-info-tile.component.scss',
})
export class GameInfoTileComponent implements OnInit {
    @Input() game: GameInfo;
    @Input() showAdminButtons: boolean = true;
    @Input() isSelected: boolean = false;

    @Output() visibilityChanged = new EventEmitter<{ updatedGame: GameInfo }>();
    @Output() deletedGame = new EventEmitter<string>();
    @Output() gameSelected = new EventEmitter<GameInfo>();

    imageUrl = signal('');
    router = inject(Router);
    boardService = inject(BoardService);
    imageService = inject(ImageService);

    validBoardSizes = ValidBoardSizes;
    hoveredGameName: string | null = null;

    ngOnInit() {
        const url = this.imageService.getGamePreviewImage(this.game._id);
        this.imageUrl.set(url);
    }

    onGameSelect(): void {
        this.gameSelected.emit(this.game);
    }

    onVisibilityChange(game: GameInfo): void {
        const updatedGame = game;
        updatedGame.visibility = !updatedGame.visibility;
        this.visibilityChanged.emit({
            updatedGame,
        });
    }

    onDeletedGame(id: string | undefined): void {
        if (id) this.deletedGame.emit(id);
    }

    onHover(gameName: string): void {
        this.hoveredGameName = gameName;
    }

    onLeave(): void {
        this.hoveredGameName = null;
    }

    navigateToBoard(game: GameInfo): void {
        this.boardService.loadBoard(game);
        this.router.navigate(['/edit']);
    }

    getSizeAsString(): string {
        const size = ValidBoardSizes[this.game.size];
        return `${size[0]} x ${size[1]}`;
    }
}
