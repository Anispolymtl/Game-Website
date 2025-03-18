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
    isTurn: boolean;
    attacker: Player;
    defender: Player;
    combatInfo: string;

    private readonly socketService: SocketClientService;
    private readonly playerService: PlayerService;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.playerService = inject(PlayerService);

        this.isInCombat = false;
        this.isTurn = false;
        this.attacker = emptyPlayer;
        this.defender = emptyPlayer;

        this.configureSockets();
    }

    configureSockets() {
        this.socketService.on(SocketEvent.combatStarted, (combattants: CombatResponse) => this.startCombat(combattants));
        this.socketService.on(SocketEvent.updateCombattants, (combattants: CombatResponse) => this.updateCombattants(combattants));
        this.socketService.on(SocketEvent.beginAttackTurn, () => this.isTurn = true);
        this.socketService.on(SocketEvent.combatInfo, (combatInfo: string) => this.showCombatInfo(combatInfo));
        this.socketService.on(SocketEvent.combatDone, () => this.isInCombat = false);
        this.socketService.on(SocketEvent.kickedFromGame, () => this.isInCombat = false);
    }

    showCombatInfo(combatInfo: string) {
        console.log('oui');
        this.isTurn = false;
        this.combatInfo = combatInfo;

        setTimeout(() => this.combatInfo = '', 3000);
    }

    evade() {
        console.log('trying to evade');
        console.log('can evade?: ' + (this.playerService.getPlayer.attributes.evade >= 0));
        if (!this.isTurn || this.playerService.getPlayer.attributes.evade <= 0) return;

        this.socketService.emit(SocketEvent.evadeAttempt);
    }

    attack() {
        if (!this.isTurn) return;

        this.socketService.emit(SocketEvent.attackAttempt);
    }

    private startCombat(combattants: CombatResponse) {
        this.isInCombat = true;

        this.updateCombattants(combattants);
    }

    private updateCombattants(combattants: CombatResponse) {
        this.attacker = combattants.attacker;
        this.defender = combattants.defender;
    }
}
