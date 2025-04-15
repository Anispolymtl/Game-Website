import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { PlayerService } from '@app/services/player/player.service';
import { EMPTY_PLAYER } from '@common/constants';
import { DiceOption } from '@common/enums';
import { Player } from '@common/interfaces';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-player-info',
    imports: [],
    templateUrl: './player-info.component.html',
    styleUrl: './player-info.component.scss',
})
export class PlayerInfoComponent implements OnInit, OnDestroy {
    currentPlayer: Player;
    diceOptions: typeof DiceOption;

    private currentPlayerSubscription: Subscription;
    private readonly playerService: PlayerService;

    constructor() {
        this.playerService = inject(PlayerService);
        this.diceOptions = DiceOption;
        this.currentPlayer = EMPTY_PLAYER;
    }

    ngOnInit(): void {
        if (!this.currentPlayerSubscription) {
            this.currentPlayerSubscription = this.playerService.currentPlayer$.subscribe((player) => {
                this.currentPlayer = player;
            });
        }
        this.currentPlayer = this.playerService.getPlayer;
    }

    ngOnDestroy(): void {
        if (this.currentPlayerSubscription) {
            this.currentPlayerSubscription.unsubscribe();
        }
    }
}
