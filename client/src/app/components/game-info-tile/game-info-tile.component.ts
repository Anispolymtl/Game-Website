import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { BoardService } from '@app/services/board/board.service';
import { CommunicationService } from '@app/services/communication/communication.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { VALID_BOARD_SIZES } from '@common/constants';
import { GameInfo, Log } from '@common/interfaces';
import { environment } from 'src/environments/environment';

@Component({
    selector: 'app-game-info-tile',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './game-info-tile.component.html',
    styleUrl: './game-info-tile.component.scss',
})
export class GameInfoTileComponent implements OnInit {
    @Input() game!: GameInfo;
    @Input() showAdminButtons: boolean = true;
    @Input() isSelected: boolean = false;

    @Output() visibilityChanged = new EventEmitter<GameInfo>();
    @Output() deletedGame = new EventEmitter<string>();
    @Output() gameSelected = new EventEmitter<GameInfo>();
    @Output() gameSelectedInvalid = new EventEmitter<void>();

    hoveredGameName: string | null = null;

    imageUrl = signal('');
    private readonly router: Router;
    private readonly boardService: BoardService;
    private readonly communicationService: CommunicationService;
    private readonly adminService: AdminPageService;
    private readonly notificationService: NotificationPopupService;

    constructor() {
        this.router = inject(Router);
        this.boardService = inject(BoardService);
        this.communicationService = inject(CommunicationService);
        this.adminService = inject(AdminPageService);
        this.notificationService = inject(NotificationPopupService);
    }

    ngOnInit(): void {
        const url = this.getGamePreviewImage(this.game._id);
        this.imageUrl.set(url);
    }

    onGameSelect(): void {
        if (!this.game._id) {
            return;
        }

        this.communicationService.getGame(this.game._id).subscribe({
            next: (res) => {
                void (res.visibility ? this.gameSelected.emit(this.game) : this.gameSelectedInvalid.emit());
            },
            error: () => {
                this.notificationService.showError(
                    this.setError('Erreur lors de la sélection du jeux', 'Le jeu a été effacé. veuillez en choisir un autre.'),
                );
                this.adminService.loadGames();
            },
        });
    }

    onVisibilityChange(game: GameInfo): void {
        const updatedGame = game;
        updatedGame.visibility = !updatedGame.visibility;
        this.visibilityChanged.emit(updatedGame);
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
                this.notificationService.showError(
                    this.setError(
                        'Erreur lors de la suppression du jeux',
                        'Le jeux que vous voulez supprimer a été supprimé par un autre utilisateur.',
                    ),
                );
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
        const size = VALID_BOARD_SIZES[this.game.size];
        return `${size[0]} x ${size[1]}`;
    }

    getDateAsString(): string {
        const date = new Date(this.game.modifDate).toLocaleString();
        return `\n ${date}`;
    }

    private getGamePreviewImage(id: string | undefined): string {
        const timestamp = new Date().getTime();
        return `${environment.socketUrl}/${id}.webp?t=${timestamp}`;
    }

    private setError(title: string, error: string): Log {
        const errors: string[] = [];
        errors.push(error);
        const errorLog: Log = {
            title,
            errors,
        };
        return errorLog;
    }
}
