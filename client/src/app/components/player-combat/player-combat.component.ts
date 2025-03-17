import { Component, inject } from '@angular/core';
// import { CombatService } from '@app/services/combat/combat.service';
import { TimerComponent } from '@app/components/timer/timer.component';
import { CombatService } from '@app/services/combat/combat.service';
import { ImageService } from '@app/services/image/image.service';
import { PlayerService } from '@app/services/player/player.service';

@Component({
    selector: 'app-player-combat',
    imports: [TimerComponent],
    templateUrl: './player-combat.component.html',
    styleUrl: './player-combat.component.scss',
})
export class PlayerCombatComponent {
    diceRolled: boolean;
    diceResult: number;
    attackResult: string;

    readonly imageService: ImageService;
    readonly combatService: CombatService;
    readonly playerService: PlayerService;

    constructor() {
        this.imageService = inject(ImageService);
        this.combatService = inject(CombatService);
        this.playerService = inject(PlayerService);
        // affect diceRool and result and attakresult with proper listener
        this.diceRolled = true;
        this.diceResult = 5;
        this.attackResult = `Vous avez pourfendu ${this.combatService.defender.name}!!`;
    }

    isEvade(): boolean {
        return this.playerService.getPlayer.attributes.evade > 0;
    }
}
