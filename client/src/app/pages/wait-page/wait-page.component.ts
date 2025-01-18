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
  players: any[] = [];
  isOrganizer: boolean = true; // Assume the current user is the organizer for this example

  ngOnInit(): void {
    this.generateAccessCode();
    this.addOrganizer();
  }

  generateAccessCode(): void {
    this.accessCode = Math.floor(1000 + Math.random() * 9000).toString();
  }

  addOrganizer(): void {
    this.players.push({
      id: 1,
      name: 'Organisateur',
      avatar: 'path/to/avatar.png',
      isOrganizer: true
    });
  }

  addVirtualPlayer(): void {
    const newPlayer = {
      id: this.players.length + 1,
      name: `Joueur Virtuel ${this.players.length}`,
      avatar: `${this.players.length + 1}`,
      isOrganizer: false
    };
    this.players.push(newPlayer);
  }

}
