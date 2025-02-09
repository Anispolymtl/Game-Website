import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameInfo } from '@common/interfaces';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-game-creation-page',
    standalone: true,
    imports: [RouterLink, CommonModule],
    templateUrl: './game-creation-page.component.html',
    styleUrls: ['./game-creation-page.component.scss'],
})
export class GameCreationPageComponent implements OnInit, OnDestroy {
    games: GameInfo[] = [];
    selectedGame: GameInfo | null = null;
    private readonly commsService = inject(CommunicationService);
    private subscription: Subscription;
    // constructor(private communicationService: CommunicationService) {}

    ngOnInit(): void {
        this.loadGames();
    }

    ngOnDestroy() {
        this.subscription.unsubscribe();
    }

    onGameSelect(event: Event): void {
        const selectedGameName = (event.target as HTMLSelectElement).value;
        this.selectedGame = this.games.find((game) => game.name === selectedGameName) || null;
    }

    createGame(): void {
        if (this.selectedGame) {
            // console.log(`Création de la partie avec le jeu : ${this.selectedGame.name}`);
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
