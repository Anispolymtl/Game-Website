import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GameInfoTileComponent } from '@app/components/game-info-tile/game-info-tile.component';
import { CommunicationService } from '@app/services/communication/communication.service';
import { GameInfo } from '@common/interfaces';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-game-creation-page',
    standalone: true,
    imports: [RouterLink, CommonModule, GameInfoTileComponent],
    templateUrl: './game-creation-page.component.html',
    styleUrls: ['./game-creation-page.component.scss'],
})
export class GameCreationPageComponent implements OnInit, OnDestroy {
    games: GameInfo[];
    selectedGame: GameInfo | null = null;

    private readonly commsService = inject(CommunicationService);
    private readonly router = inject(Router);
    private subscription: Subscription;

    ngOnInit(): void {
        this.loadGames();
    }

    ngOnDestroy(): void {
        this.subscription.unsubscribe();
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
            alert('Veuillez sélectionner un jeu avant de créer une partie.');
        }
    }

    private loadGames(): void {
        this.subscription = this.commsService.getAllGames(true).subscribe((serverGames) => {
            this.games = serverGames;
        });
    }
}
