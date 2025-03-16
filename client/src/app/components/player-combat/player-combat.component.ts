import { Component, inject } from '@angular/core';
// import { CombatService } from '@app/services/combat/combat.service';
import { ImageService } from '@app/services/image/image.service';
import { PlayerService } from '@app/services/player/player.service';
import { emptyPlayer } from '@common/constants';
import { Player } from '@common/interfaces';
import { TimerComponent } from '@app/components/timer/timer.component';

@Component({
    selector: 'app-player-combat',
    imports: [TimerComponent],
    templateUrl: './player-combat.component.html',
    styleUrl: './player-combat.component.scss',
})
export class PlayerCombatComponent {
    title: string;
    currentPlayer: Player;
    enemyPlayer: Player;
    diceRolled: boolean;
    diceResult: number;
    attackResult: string;

    // private readonly combatService: CombatService;
    private readonly playerService: PlayerService;
    private readonly imageService: ImageService;

    constructor() {
        this.playerService = inject(PlayerService);
        //  this.combatService = inject(CombatService);
        this.imageService = inject(ImageService);
        this.currentPlayer = this.playerService.getPlayer;
        this.enemyPlayer = emptyPlayer;
        // affect diceRool and result and attakresult with proper listener
        this.diceRolled = true;
        this.diceResult = 5;
        this.attackResult = `Vous avez pourfendu ${this.enemyPlayer.name}!!`;

        this.setTitle(this.currentPlayer.name, this.enemyPlayer.name);
    }

    setTitle(name1: string, name2: string): void {
        this.title = `Combat initié entre ${name1} et ${name2}!`;
    }

    getCurrentPlayerAvatar(): string {
        return this.imageService.getAvatarImage(this.currentPlayer.avatar);
    }

    getEnemyPlayerAvatar(): string {
        return this.imageService.getAvatarImage(this.enemyPlayer.avatar);
    }

    cantBeEvaded(): boolean {
        return this.currentPlayer.attributes.evade === 0;
    }

    attackAction(): void {
        this.currentPlayer = this.playerService.getPlayer;
        // this.combatService.attack(); // await this with listener
        this.attackResult = `Vous avez pourfendu ${this.enemyPlayer.name}!!`; // put this in the listener
    }

    evadeAction(): void {
        if (this.currentPlayer.attributes.evade > 0) {
            //  this.combatService.evade();
        }
    }
}
