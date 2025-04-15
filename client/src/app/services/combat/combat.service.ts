import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { COMBAT_INFO_TIMER_MS, EMPTY_PLAYER, END_OF_COMBAT_MESSAGE_TIMER_MS } from '@common/constants';
import { AttackResult, CombatDone, CombatResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

@Injectable({
    providedIn: 'root',
})
export class CombatService {
    isInCombat: boolean;
    isPlayerTurn: boolean;
    diceRolled: boolean;
    attacker: Player;
    defender: Player;
    combatInfo: string;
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

        this.isInCombat = false;
        this.isPlayerTurn = false;
        this.diceRolled = false;
        this.attacker = EMPTY_PLAYER;
        this.defender = EMPTY_PLAYER;
        this.combatInfo = '';
        this.attackerRoll = 0;
        this.defenderRoll = 0;

        this.configureSockets();
    }

    configureSockets(): void {
        this.socketService.on(SocketEvent.CombatStarted, (combatants: CombatResponse) => this.startCombat(combatants));
        this.socketService.on(SocketEvent.UpdateCombatants, (combatants: CombatResponse) => this.updateCombatants(combatants));
        this.socketService.on(SocketEvent.BeginAttackTurn, () => (this.isPlayerTurn = true));
        this.socketService.on(SocketEvent.CombatInfo, (combatInfo: string) => this.showCombatInfo(combatInfo));
        this.socketService.on(SocketEvent.CombatDone, (combatResult: CombatDone) => this.combatDone(combatResult));
        this.socketService.on(SocketEvent.KickedFromGame, () => this.kicked());
        this.socketService.on(SocketEvent.UpdateDiceResults, (diceResults: AttackResult) => this.updateDiceResults(diceResults));
        this.socketService.on(SocketEvent.TeamCombatError, () => {
            this.notificationService.showError({
                title: 'Combat impossible',
                errors: ['Vous ne pouvez pas attaquer un joueur de votre équipe!'],
            });
        });
    }

    showCombatInfo(combatInfo: string): void {
        this.isPlayerTurn = false;
        this.combatInfo = combatInfo;

        setTimeout(() => (this.combatInfo = ''), COMBAT_INFO_TIMER_MS);
    }

    evade(): void {
        if (!this.isPlayerTurn || this.playerService.getPlayer.attributes.evade <= 0) return;

        this.socketService.emit(SocketEvent.EvadeAttempt);
    }

    attack(): void {
        if (!this.isPlayerTurn) return;
        this.socketService.emit(SocketEvent.AttackAttempt);
    }

    private combatDone(combatResult: CombatDone): void {
        this.isInCombat = false;
        if (!combatResult) return;
        let snackbarMessage = '';

        if (combatResult.winner) {
            snackbarMessage =
                this.playerService.getPlayer.name === combatResult.winner ? 'Vous avez remporter le combat!' : 'Vous avez perdu le combat!';
        } else if (combatResult.evaded) {
            snackbarMessage =
                this.playerService.getPlayer.name === combatResult.evaded ? 'Vous avez réussi a vous évader!' : "Le combatant enemie s'est évadé!";
        } else if (combatResult.message) {
            snackbarMessage = combatResult.message;
        }

        this.snackBar.open(snackbarMessage, 'Close', {
            duration: END_OF_COMBAT_MESSAGE_TIMER_MS,
            horizontalPosition: 'center',
            verticalPosition: 'bottom',
            panelClass: ['custom-snack-bar'],
        });
    }

    private kicked(): void {
        this.diceRolled = false;
        this.isInCombat = false;
        this.isPlayerTurn = false;
    }

    private startCombat(combatants: CombatResponse): void {
        this.isInCombat = true;
        this.updateCombatants(combatants);
    }

    private updateCombatants(combatants: CombatResponse): void {
        this.attacker = combatants.attacker;
        this.defender = combatants.defender;
    }

    private updateDiceResults(diceResults: AttackResult): void {
        this.attackerRoll = diceResults.attackerRoll;
        this.defenderRoll = diceResults.defenderRoll;
        this.diceRolled = true;

        setTimeout(() => (this.diceRolled = false), COMBAT_INFO_TIMER_MS);
    }
}
