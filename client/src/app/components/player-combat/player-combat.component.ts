import { Component } from '@angular/core';
import { PlayerService } from '@app/services/player/player.service';

@Component({
  selector: 'app-player-combat',
  imports: [],
  templateUrl: './player-combat.component.html',
  styleUrl: './player-combat.component.scss'
})
export class PlayerCombatComponent {
    title: string;

    constructor(private readonly playerService: PlayerService) {
      this.setTitle("player1", "player2");
    }

    setTitle(name1: string, name2: string): void {
      this.title = `Combat initié entre ${name1} et ${name2}!`;
    }

    attackAction() {
      this.playerService.getPlayer;
    }

    evadeAction() {

    }
}
