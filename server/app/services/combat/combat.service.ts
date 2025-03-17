import { RoomInfo } from '@app-server/classes/roomInfo';
import { EVADE_CHANCE } from '@app-server/constants/constants';
import { CombatOption } from '@common/constants';
import { CombatResponse, Player, PlayerAttributes } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
import { RoomStateService } from '../room-state/room-state.service';

@Injectable()
export class CombatService {
    constructor(
        private readonly roomService: RoomStateService,
    ) {}

    startCombat(roomId: string, attackerId: string, defenderId: string) {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        const attacker = roomInfo.getPlayer(attackerId);
        const defender = roomInfo.getPlayer(defenderId);

        attacker.isInCombat = true;
        defender.isInCombat = true;

        this.resetAttributes(attacker.attributes, defender.attributes);

        roomInfo.combatOrder = [attacker, defender]
            .sort((att: Player, def: Player) => att.attributes.speed - def.attributes.speed)
            .map((player) => player.id);

        roomInfo.currentAttacker = 0;

        roomInfo.emitToCombat(SocketEvent.combatStarted, { player1: attacker, player2: defender } as CombatResponse);

        this.initiateAttack(roomInfo);
    }

    private resetAttributes(attackerAttr: PlayerAttributes, defenderAttr: PlayerAttributes) {
        attackerAttr.evade = 2;
        defenderAttr.evade = 2;

        attackerAttr.health = attackerAttr.maxHealth;
        defenderAttr.health = defenderAttr.maxHealth;
    }

    private initiateAttack(roomInfo: RoomInfo) {
        const attackerId = roomInfo.currentAttacker[roomInfo.currentAttacker];
        const timerDelay = roomInfo.getPlayerAttributes(attackerId).evade > 0 ? 5 : 3;

        roomInfo.timer.setSecondary((combatOption: CombatOption) => {
            this.combatLoop(roomInfo, combatOption);
        }, timerDelay, roomInfo.combatOrder, CombatOption.ATTACK);
    }

    private combatLoop(roomInfo: RoomInfo, combatOption: CombatOption) {
        const combatDoneMessage = this.combatTurn(roomInfo, combatOption);

        if (!combatDoneMessage) {
            roomInfo.currentAttacker++;
            roomInfo.currentAttacker %= roomInfo.combatOrder.length;
            this.initiateAttack(roomInfo);
        } else {
            roomInfo.emitToCombat(SocketEvent.combatDone, combatDoneMessage)
        }
    }

    private combatTurn(roomInfo: RoomInfo, combatOption: CombatOption): string {
        const attackerId = roomInfo.combatOrder[roomInfo.currentAttacker];
        const attacker = roomInfo.getPlayer(attackerId);

        if (combatOption === CombatOption.EVADE && attacker.attributes.evade > 0) {
            return this.evade(roomInfo);
        }
    }

    private evade(roomInfo: RoomInfo): string {
        let evadeMessage = '';
        const isEvaded = Math.random() < EVADE_CHANCE;
        const player = roomInfo.getPlayer(roomInfo.combatOrder[roomInfo.currentAttacker]);

        if (!isEvaded) {
            player.attributes.evade--;
        } else {
            evadeMessage = `${player.name} s'est évadé!`;
            roomInfo.emitToCombat(SocketEvent.combatInfo, evadeMessage);
        }

        return evadeMessage;
    }
}
