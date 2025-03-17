import { inject, Injectable } from '@angular/core';
import { emptyPlayer } from '@common/constants';
import { CombatResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { PlayerService } from '../player/player.service';
import { SocketClientService } from '../socket-client/socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class CombatService {
    isInCombat: boolean;
    isAttacking: boolean;
    attacker: Player;
    defender: Player;

    private readonly socketService: SocketClientService;
    private readonly playerService: PlayerService;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.playerService = inject(PlayerService);

        this.isInCombat = false;
        this.isAttacking = false;
        this.attacker = emptyPlayer;
        this.defender = emptyPlayer;

        this.configureSockets();
    }

    configureSockets() {
        this.socketService.on(SocketEvent.combatStarted, (combattants: CombatResponse) => this.startCombat(combattants));
    }

    evade() {
        if (this.playerService.getPlayer.attributes.evade <= 0) return;

        this.socketService.emit(SocketEvent.evadeAttempt)
    }

    private startCombat(combattants: CombatResponse) {
        this.isInCombat = true;

        this.attacker = combattants.attacker;
        this.defender = combattants.defender;
    }
}
