import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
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
    adminService = inject(AdminPageService);
    games: GameInfo[];
    selectedGame: GameInfo | null = null;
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
        this.subscription = this.adminService.games$.subscribe((serverGames: GameInfo[]) => {
            const filteredGames = serverGames.filter((game) => game.visibility);
            this.games = filteredGames;
        });
    }
}
