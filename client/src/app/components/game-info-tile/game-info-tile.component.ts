import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { BoardService } from '@app/services/board/board.service';
import { CommunicationService } from '@app/services/communication/communication.service';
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
    @Output() gameSelectedInvalid = new EventEmitter<void>();

    imageUrl = signal('');
    router = inject(Router);
    boardService = inject(BoardService);
    imageService = inject(ImageService);
    communicationService = inject(CommunicationService);
    adminService = inject(AdminPageService);

    validBoardSizes = ValidBoardSizes;
    hoveredGameName: string | null = null;

    ngOnInit() {
        const url = this.imageService.getGamePreviewImage(this.game._id);
        this.imageUrl.set(url);
    }

    onGameSelect(): void {
        if (!this.game._id) {
            return;
        }

        this.communicationService.getGame(this.game._id).subscribe({
            next: (res) => {
                if (res.visibility) {
                    this.gameSelected.emit(this.game);
                } else {
                    this.gameSelectedInvalid.emit();
                }
            },
            error: (err) => {
                alert(`Erreur: Le jeu a été effacé`);
                this.adminService.loadGames();
            },
        });
    }

    onVisibilityChange(game: GameInfo): void {
        const updatedGame = game;
        updatedGame.visibility = !updatedGame.visibility;
        this.visibilityChanged.emit({
            updatedGame,
        });
    }

    onDeletedGame(id: string | undefined): void {
        if (!id) {
            return;
        }

        this.communicationService.getGame(id).subscribe({
            next: () => {
                this.deletedGame.emit(id);
            },
            error: () => {
                alert('Le jeux que vous voulez supprimer a été supprimé par un autre utilisateur.');
                this.adminService.loadGames();
            },
        });
    }

    onHover(gameName: string): void {
        this.hoveredGameName = gameName;
    }

    onLeave(): void {
        this.hoveredGameName = null;
    }

    navigateToBoard(game: GameInfo): void {
        this.boardService.loadGameInfo(game);
        this.router.navigate(['/edit']);
    }

    getSizeAsString(): string {
        const size = ValidBoardSizes[this.game.size];
        return `${size[0]} x ${size[1]}`;
    }

    getDateAsString(): string {
        const date = new Date(this.game.modifDate).toLocaleString();
        return `\n ${date}`;
    }
}
