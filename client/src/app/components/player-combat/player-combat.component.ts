import { Component, inject } from '@angular/core';
import { CombatService } from '@app/services/combat/combat.service';
import { ImageService } from '@app/services/image/image.service';
import { PlayerService } from '@app/services/player/player.service';
import { Player } from '@common/interfaces';

@Component({
  selector: 'app-player-combat',
  imports: [],
  templateUrl: './player-combat.component.html',
  styleUrl: './player-combat.component.scss'
})
export class PlayerCombatComponent {
    title: string;
    currentPlayer: Player;
    enemyPlayer: Player;

    private readonly combatService: CombatService;
    private readonly playerService: PlayerService;
    private readonly imageService: ImageService;

    constructor() {
      this.playerService = inject(PlayerService);
      this.combatService = inject(CombatService);
      this.imageService = inject(ImageService);
      this.currentPlayer = this.playerService.getPlayer;

      this.setTitle("player1", "player2");
    }

    setTitle(name1: string, name2: string): void {
      this.title = `Combat initié entre ${name1} et ${name2}!`;
    }


    attackAction() {
      this.playerService.getPlayer;
      this.combatService.attack();
    }

    evadeAction() {
      if(this.currentPlayer.attributes.evade > 0) {
          this.combatService.evade();
      }
    }
}
