import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GameInfoTileComponent } from '@app/components/game-info-tile/game-info-tile.component';
import { CommunicationService } from '@app/services/communication/communication.service';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { ErrorPopupComponent } from '@app/components/error-popup/error-popup.component';
import { GameInfo, Log } from '@common/interfaces';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-game-creation-page',
    standalone: true,
    imports: [RouterLink, CommonModule, GameInfoTileComponent, ErrorPopupComponent],
    templateUrl: './game-creation-page.component.html',
    styleUrls: ['./game-creation-page.component.scss'],
})
export class GameCreationPageComponent implements OnInit, OnDestroy {
    games: GameInfo[];
    selectedGame: GameInfo | null = null;

    private readonly commsService = inject(CommunicationService);
    private readonly router = inject(Router);
    private readonly errorPopupService = inject(ErrorPopupService);
    private subscription: Subscription = new Subscription();

    ngOnInit(): void {
        this.loadGames();
    }

    ngOnDestroy(): void {
        if (this.subscription) {
            this.subscription.unsubscribe();
        }
    }

    onGameSelect(game: GameInfo): void {
        this.selectedGame = game;
    }

    onGameSelectInvalid() {
        this.loadGames();
    }

    createGame(): void {
        if (this.selectedGame) {
            this.router.navigate(['/creation-form'], { queryParams: { gameId: this.selectedGame._id } });
        } else {
            const errorLog: Log = {
                title: 'Erreur de création de partie',
                errors: ['Veuillez sélectionner un jeu avant de créer une partie.'],
            };
            this.errorPopupService.showError(errorLog);
        }
    }

    private loadGames(): void {
        this.subscription = this.commsService.getAllGames(true).subscribe((serverGames) => {
            this.games = serverGames;
        });
    }
}
