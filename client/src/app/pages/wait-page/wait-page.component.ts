import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-wait-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './wait-page.component.html',
  styleUrl: './wait-page.component.scss'
})
export class WaitPageComponent {
  accessCode: string;
  players: any[] = [];// Tableau pour stocker les informations des joueurs 
  isOrganizer: boolean = true; // Indique si l'utilisateur actuel est l'organisateur de la partie

  ngOnInit(): void {
    this.generateAccessCode(); // Génère un code d'accès à 4 chiffres aléatoires lors de l'initialisation du composant
    this.addOrganizer();
  }

  generateAccessCode(): void {
    this.accessCode = Math.floor(1000 + Math.random() * 9000).toString();
  }

  addOrganizer(): void {
    this.players.push({
      id: 1,
      name: 'Organisateur',
      avatar: 'path/to/avatar.png',// Chemin vers l'avatar de l'organisateur
      isOrganizer: true
    });
  }

  addVirtualPlayer(): void {
    // Ajoute un joueur virtuel à la liste des joueurs
    const newPlayer = {
      id: this.players.length + 1,
      name: `Joueur Virtuel ${this.players.length}`,
      avatar: `${this.players.length + 1}`,
      isOrganizer: false
    };
    this.players.push(newPlayer);
  }

}
