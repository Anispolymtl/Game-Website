import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Game {
  id: number;
  name: string;
  description: string;
  visible: boolean;
}

@Component({
  selector: 'app-game-creation-page', // Sélecteur CSS pour identifier ce composant
  imports: [RouterLink, CommonModule], // Modules importés pour être utilisés dans le template
  templateUrl: './game-creation-page.component.html', // Chemin vers le fichier de template HTML du composant
  styleUrls: ['./game-creation-page.component.scss'] // Chemin vers le fichier de styles CSS du composant
})
export class GameCreationPageComponent implements OnInit {
  // Tableau de jeux initialisé avec des objets de type Game
  games: Game[] = [
    { id: 1, name: 'Jeu 1', description: 'Description du Jeu 1', visible: true },
    { id: 2, name: 'Jeu 2', description: 'Description du Jeu 2', visible: true },
    { id: 3, name: 'Jeu 3', description: 'Description du Jeu 3', visible: true },
    { id: 4, name: 'Jeu 4', description: 'Description du Jeu 4', visible: true },
    { id: 5, name: 'Jeu 5', description: 'Description du Jeu 5', visible: true }
    // Ajouter d'autres jeux si nécessaire
  ];
  selectedGame: Game | null = null; // Jeu actuellement sélectionné, initialisé à null

  //constructor(private router: Router) {} // Constructeur de la classe GameCreationPageComponent avec injection du service Router pour la navigation

  ngOnInit(): void {
    this.loadGames(); // Appel de la méthode loadGames après l'initialisation du composant
  }

  loadGames(): void {
    // Filtre les jeux pour ne garder que ceux qui sont visibles
    this.games = this.games.filter(game => game.visible);
  }

  onGameSelect(event: Event): void {
    // Met à jour le jeu sélectionné en fonction de l'option choisie dans la boîte déroulante
    const selectedGameId = (event.target as HTMLSelectElement).value;
    this.selectedGame = this.games.find(game => game.id === +selectedGameId) || null;
  }

  createGame(): void {
    if (this.selectedGame) {
      // Logique pour créer une partie avec le jeu sélectionné
      console.log(`Création de la partie avec le jeu : ${this.selectedGame.name}`);
      // Redirection ou autre logique
    } else {
      alert('Veuillez sélectionner un jeu avant de créer une partie.');
    }
  }
}