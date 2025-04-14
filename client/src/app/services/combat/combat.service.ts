import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { COMBAT_INFO_TIMER_MS, emptyPlayer, END_OF_COMBAT_MESSAGE_TIMER_MS } from '@common/constants';
import { AttackResult, CombatResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

@Injectable({
    providedIn: 'root',
})
export class CombatService {
    isInCombat: boolean;
    isTurn: boolean;
    attacker: Player;
    defender: Player;
    combatInfo: string;
    diceRolled: boolean;
    attackerRoll: number;
    defenderRoll: number;

    private readonly socketService: SocketClientService;
    private readonly playerService: PlayerService;
    private readonly snackBar: MatSnackBar;
    private readonly notificationService: NotificationPopupService;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.playerService = inject(PlayerService);
        this.snackBar = inject(MatSnackBar);
        this.notificationService = inject(NotificationPopupService);

        this.diceRolled = false;
        this.isInCombat = false;
        this.isTurn = false;
        this.attacker = emptyPlayer;
        this.defender = emptyPlayer;

        this.attackerRoll = 0;
        this.defenderRoll = 0;

        this.configureSockets();
    }

    configureSockets() {
        this.socketService.on(SocketEvent.CombatStarted, (combatants: CombatResponse) => this.startCombat(combatants));
        this.socketService.on(SocketEvent.UpdateCombatants, (combatants: CombatResponse) => this.updateCombatants(combatants));
        this.socketService.on(SocketEvent.BeginAttackTurn, () => (this.isTurn = true));
        this.socketService.on(SocketEvent.CombatInfo, (combatInfo: string) => this.showCombatInfo(combatInfo));
        this.socketService.on(SocketEvent.CombatDone, (endMessage: string) => this.combatDone(endMessage));
        this.socketService.on(SocketEvent.KickedFromGame, () => this.kicked());
        this.socketService.on(SocketEvent.UpdateDiceResults, (diceResults: AttackResult) => this.updateDiceResults(diceResults));
        this.socketService.on(SocketEvent.TeamCombatError, () => {
            this.notificationService.showError({
                title: 'Combat impossible',
                errors: ['Vous ne pouvez pas attaquer un joueur de votre équipe!'],
            });
        });
    }

    showCombatInfo(combatInfo: string) {
        this.isTurn = false;
        this.combatInfo = combatInfo;

        setTimeout(() => (this.combatInfo = ''), COMBAT_INFO_TIMER_MS);
    }

    evade() {
        if (!this.isTurn || this.playerService.getPlayer.attributes.evade <= 0) return;

        this.socketService.emit(SocketEvent.EvadeAttempt);
    }

    attack() {
        if (!this.isTurn) return;
        this.socketService.emit(SocketEvent.AttackAttempt);
    }

    private combatDone(endMessage: string) {
        this.isInCombat = false;

        this.snackBar.open(endMessage, 'Close', {
            duration: END_OF_COMBAT_MESSAGE_TIMER_MS,
            horizontalPosition: 'center',
            verticalPosition: 'bottom',
            panelClass: ['custom-snack-bar'],
        });
    }

    private kicked() {
        this.diceRolled = false;
        this.isInCombat = false;
        this.isTurn = false;
    }

    private startCombat(combatants: CombatResponse) {
        this.isInCombat = true;

        this.updateCombatants(combatants);
    }

    private updateCombatants(combatants: CombatResponse) {
        this.attacker = combatants.attacker;
        this.defender = combatants.defender;
    }

    private updateDiceResults(diceResults: AttackResult) {
        this.attackerRoll = diceResults.attackerRoll;
        this.defenderRoll = diceResults.defenderRoll;
        this.diceRolled = true;

        setTimeout(() => (this.diceRolled = false), COMBAT_INFO_TIMER_MS);
    }
}
