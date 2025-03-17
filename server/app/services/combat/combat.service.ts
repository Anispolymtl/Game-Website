import { RoomInfo } from '@app-server/classes/roomInfo';
import { GameEvents } from '@app-server/constants/game-events';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { CombatOption, DiceSides, TileType } from '@common/constants';
import { AttackResult, CombatResponse, Player, PlayerAttributes } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DiceOption } from '@common/constants';
import { EVADE_CHANCE, ICE_DEBUFF } from '@app-server/constants/constants';
import { PlayerData } from '@app-server/constants/interfaces';

@Injectable()
export class CombatService {
    constructor(
        private readonly roomService: RoomStateService,
        private readonly eventEmitter: EventEmitter2,
    ) {}

    startCombat(roomId: string, attackerId: string, defenderId: string) {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        const attacker = roomInfo.getPlayer(attackerId);
        const defender = roomInfo.getPlayer(defenderId);

        attacker.isInCombat = true;
        defender.isInCombat = true;

        this.resetAttributes(attacker.attributes, defender.attributes);

        roomInfo.combatOrder = [attacker.id, defender.id];
        roomInfo.currentAttacker = attacker.attributes.speed >= defender.attributes.speed ? 0 : 1;
        roomInfo.timer.savePrimary();

        roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, attacker, attackerId);
        roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, defender, defenderId);
        roomInfo.emitToCombat(SocketEvent.combatStarted, { attacker, defender } as CombatResponse);

        this.initiateAttack(roomInfo);
    }

    evadeAttempt(roomId: string, playerId: string): void {
        console.log('evade attempt');
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (roomInfo.combatOrder[roomInfo.currentAttacker] !== playerId) return;

        const playerAttr = roomInfo.getPlayerAttributes(playerId);

        if (playerAttr.evade <= 0) return;

        console.log('evade going through!');
        roomInfo.timer.end(CombatOption.EVADE);
    }

    private resetAttributes(attackerAttr: PlayerAttributes, defenderAttr: PlayerAttributes) {
        attackerAttr.evade = 2;
        defenderAttr.evade = 2;

        attackerAttr.health = attackerAttr.maxHealth;
        defenderAttr.health = defenderAttr.maxHealth;
    }

    private initiateAttack(roomInfo: RoomInfo) {
        const turnAttackerId = roomInfo.combatOrder[roomInfo.currentAttacker];
        const timerDelay = roomInfo.getPlayerAttributes(turnAttackerId).evade > 0 ? 5 : 3;
        roomInfo.emitToPlayer(SocketEvent.beginAttackTurn, null, turnAttackerId);

        roomInfo.timer.setSecondary((combatOption: CombatOption) => {
            this.combatLoop(roomInfo, combatOption);
        }, timerDelay, roomInfo.combatOrder, CombatOption.ATTACK);
    }

    private combatLoop(roomInfo: RoomInfo, combatOption: CombatOption) {
        const combatDoneMessage = this.combatTurn(roomInfo, combatOption);

        roomInfo.timer.setSecondary(() => {
            if (!combatDoneMessage) {
                roomInfo.currentAttacker++;
                roomInfo.currentAttacker %= roomInfo.combatOrder.length;
                this.initiateAttack(roomInfo);
            } else {
                roomInfo.emitToCombat(SocketEvent.combatDone, combatDoneMessage);
                roomInfo.timer.loadPrimary();
                this.eventEmitter.emit(GameEvents.combatEnded, { player: roomInfo.turnOrder[roomInfo.currentTurn], room: roomInfo.id });
            }
        }, 2, roomInfo.combatOrder);
    }

    private combatTurn(roomInfo: RoomInfo, combatOption: CombatOption): string {
        const turnAttackerId = roomInfo.combatOrder[roomInfo.currentAttacker];
        const turnAttacker = roomInfo.getPlayer(turnAttackerId);
        let turnMessage = '';

        if (combatOption === CombatOption.EVADE && turnAttacker.attributes.evade > 0) {
            console.log('evading!');
            turnMessage = this.evade(roomInfo);
        } else roomInfo.emitToCombat(SocketEvent.combatInfo, 'nothing');

        roomInfo.emitToCombat(SocketEvent.updateCombattants, {
            attacker: roomInfo.getPlayer(roomInfo.combatOrder[0]),
            defender: roomInfo.getPlayer(roomInfo.combatOrder[1]),
        } as CombatResponse)

        return turnMessage;
    }

    private evade(roomInfo: RoomInfo): string {
        let evadeMessage = '';
        const isEvaded = Math.random() < EVADE_CHANCE;
        const player = roomInfo.getPlayer(roomInfo.combatOrder[roomInfo.currentAttacker]);

        if (!isEvaded) {
            player.attributes.evade--;
            roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, player, player.id);
            roomInfo.emitToCombat(SocketEvent.combatInfo, `${player.name} a tenté s'évader, mais a échoué!`);
        } else {
            console.log('actually evaded');
            evadeMessage = `${player.name} s'est évadé!`;
            roomInfo.emitToCombat(SocketEvent.combatInfo, evadeMessage);
        }

        return evadeMessage;
    }

    private attack(roomInfo: RoomInfo): string {
        const turnDefenderIndex = roomInfo.currentAttacker === 0 ? 1 : 0;
        const turnAttacker = roomInfo.getPlayerData(roomInfo.combatOrder[roomInfo.currentAttacker]);
        const turnDefender = roomInfo.getPlayerData(roomInfo.combatOrder[turnDefenderIndex]);

        const attackResult = this.calculateAttack(roomInfo, turnAttacker, turnDefender);

        if (attackResult.defenderRoll - attackResult.attackerRoll > 0) {
            turnDefender.player.attributes.health
        }
    }

    private calculateAttack(roomInfo: RoomInfo, attackerData: PlayerData, defenderData: PlayerData): AttackResult {
        const attackDiceSidess = attackerData.player.attributes.d4 === DiceOption.ATTACK ? DiceSides.D4 : DiceSides.D6;
        const defendDiceSidess = defenderData.player.attributes.d4 === DiceOption.DEFENSE ? DiceSides.D4 : DiceSides.D6;

        const attackerAdjustment = roomInfo.getBoardTile(attackerData.coords.current).type === TileType.ICE ? ICE_DEBUFF : 0;
        const defenderAdjustment = roomInfo.getBoardTile(defenderData.coords.current).type === TileType.ICE ? ICE_DEBUFF : 0;

        const attackerRoll = this.rollDie(attackDiceSidess, attackerAdjustment);
        const defenderRoll = this.rollDie(defendDiceSidess, defenderAdjustment);

        return { attackerRoll, defenderRoll };
    }

    private rollDie(faces: DiceSides, adjustment: number) {
        return Math.ceil(Math.random() * faces) + adjustment;
    }

    damagePlayer(roomInfo: RoomInfo, player: Player, amount: number) {

    }
}
