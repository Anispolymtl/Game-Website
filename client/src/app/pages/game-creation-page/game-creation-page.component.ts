import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
// import {GameInfo} from '@common/interfaces';

// Importer l'interface de common
interface Game {
    id: number;
    name: string;
    description: string;
    visible: boolean;
}

@Component({
    selector: 'app-game-creation-page',
    standalone: true,
    imports: [RouterLink, CommonModule],
    templateUrl: './game-creation-page.component.html',
    styleUrls: ['./game-creation-page.component.scss'],
})
export class GameCreationPageComponent implements OnInit {
    games: Game[] = [
        //* **Lorsqu'on merge avec la page admin, retirer tous ces hardcode Jeu et utiliser le communication services pour get les games****//
        { id: 1, name: 'Jeu 1', description: 'Description du Jeu 1', visible: true },
        { id: 2, name: 'Jeu 2', description: 'Description du Jeu 2', visible: true },
        { id: 3, name: 'Jeu 3', description: 'Description du Jeu 3', visible: true },
        { id: 4, name: 'Jeu 4', description: 'Description du Jeu 4', visible: true },
        { id: 5, name: 'Jeu 5', description: 'Description du Jeu 5', visible: true },
    ];
    selectedGame: Game | null = null;

    // constructor(private communicationService: CommunicationService) {}

    ngOnInit(): void {
        this.loadGames();
    }

    loadGames(): void {
        this.games = this.games.filter((game) => game.visible);
        // this.communicationService.getVisibleGames();
    }

    onGameSelect(event: Event): void {
        const selectedGameId = (event.target as HTMLSelectElement).value;
        this.selectedGame = this.games.find((game) => game.id === +selectedGameId) || null;
    }

    createGame(): void {
        if (this.selectedGame) {
            // console.log(`Création de la partie avec le jeu : ${this.selectedGame.name}`);
        } else {
            alert('Veuillez sélectionner un jeu avant de créer une partie.');
        }
    }
}
