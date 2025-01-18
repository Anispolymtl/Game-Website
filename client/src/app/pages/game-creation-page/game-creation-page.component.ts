import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

interface Game {
  id: number;
  name: string;
  description: string;
  visible: boolean;
}

@Component({
  selector: 'app-game-creation-page',
  imports: [RouterLink, CommonModule],
  templateUrl: './game-creation-page.component.html',
  styleUrls: ['./game-creation-page.component.scss']
})
export class GameCreationPageComponent implements OnInit {
  games: Game[] = [
    { id: 1, name: 'Jeu 1', description: 'Description du Jeu 1', visible: true },
    { id: 2, name: 'Jeu 2', description: 'Description du Jeu 2', visible: true },
    // Ajouter d'autres jeux si nécessaire
  ];
  selectedGame: Game | null = null;

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.loadGames();
  }

  loadGames(): void {
    this.games = this.games.filter(game => game.visible);
  }

  selectGame(game: Game): void {
    this.selectedGame = game;
  }

  createGame(): void {
    if (this.selectedGame) {
      const gameCreated = this.createGameSession(this.selectedGame);
      if (gameCreated) {
        this.router.navigate(['/creationform']);
      } else {
        alert('Le jeu sélectionné a été supprimé ou caché. Veuillez choisir un autre jeu.');
        this.loadGames();
      }
    }
  }

  createGameSession(selectedGame: Game): boolean {
    const game = this.games.find(game => game.id === selectedGame.id);
    if (game && game.visible) {
      // Logique pour créer la partie
      return true;
    }
    return false;
  }

  getGameList(): string {
    return this.games.map(game => `
      <li (click)="selectGame(${game.id})" [class.selected]="selectedGame && selectedGame.id === ${game.id}">
        <h3>${game.name}</h3>
        <p>${game.description}</p>
      </li>
    `).join('');
  }
}