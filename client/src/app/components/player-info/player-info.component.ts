import { Component, inject, OnInit } from '@angular/core';
import { PlayerService } from '@app/services/player/player.service';
import { DiceOption } from '@common/constants';
import { Player } from '@common/interfaces';

@Component({
    selector: 'app-player-info',
    imports: [],
    templateUrl: './player-info.component.html',
    styleUrl: './player-info.component.scss',
})
export class PlayerInfoComponent implements OnInit {
    playerService = inject(PlayerService);
    player: Player;

    dOptions: typeof DiceOption;

    constructor() {
        this.dOptions = DiceOption;
    }

    ngOnInit() {
        this.player = this.playerService.getPlayer;
    }
}
