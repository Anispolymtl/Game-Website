import { RoomInfo } from '@app-server/classes/roomInfo';
import { EVADE_CHANCE, EVADE_COMBAT_TURN_TIME_SEC, ICE_DEBUFF, NON_EVADE_COMBAT_TURN_TIME_SEC, WINNING_SCORE } from '@app-server/constants/constants';
import { GameEvents } from '@app-server/constants/game-events';
import { GameIds, PlayerData } from '@app-server/constants/interfaces';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { CombatOption, DiceOption, DiceSides, TileType } from '@common/constants';
import { AttackResult, CombatResponse, Player, PlayerAttributes } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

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
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (roomInfo.combatOrder[roomInfo.currentAttacker] !== playerId) return;

        const playerAttr = roomInfo.getPlayerAttributes(playerId);

        if (playerAttr.evade <= 0) return;

        roomInfo.timer.end(CombatOption.EVADE);
    }

    attackAttempt(roomId: string, playerId: string): void {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (roomInfo.combatOrder[roomInfo.currentAttacker] !== playerId) return;

        roomInfo.timer.end(CombatOption.ATTACK);
    }

    private resetAttributes(attackerAttr: PlayerAttributes, defenderAttr: PlayerAttributes) {
        attackerAttr.evade = 2;
        defenderAttr.evade = 2;

        attackerAttr.health = attackerAttr.maxHealth;
        defenderAttr.health = defenderAttr.maxHealth;
    }

    private initiateAttack(roomInfo: RoomInfo) {
        const turnAttackerId = roomInfo.combatOrder[roomInfo.currentAttacker];
        const timerDelay = roomInfo.getPlayerAttributes(turnAttackerId).evade > 0 ? EVADE_COMBAT_TURN_TIME_SEC : NON_EVADE_COMBAT_TURN_TIME_SEC;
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
                delete roomInfo.combatOrder;
                delete roomInfo.currentAttacker;
                roomInfo.timer.loadPrimary();
                this.eventEmitter.emit(GameEvents.CombatEnded, { player: roomInfo.turnOrder[roomInfo.currentTurn], room: roomInfo.id });
            }
        }, 2, roomInfo.combatOrder);
    }

    private combatTurn(roomInfo: RoomInfo, combatOption: CombatOption): string {
        const turnAttackerId = roomInfo.combatOrder[roomInfo.currentAttacker];
        const turnAttacker = roomInfo.getPlayer(turnAttackerId);
        let turnMessage = '';

        if (combatOption === CombatOption.EVADE && turnAttacker.attributes.evade > 0) {
            turnMessage = this.evade(roomInfo);
        } else {
            turnMessage = this.attack(roomInfo);
        }

        roomInfo.emitToCombat(SocketEvent.updateCombattants, {
            attacker: roomInfo.getPlayer(roomInfo.combatOrder[0]),
            defender: roomInfo.getPlayer(roomInfo.combatOrder[1]),
        } as CombatResponse);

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
        const resultDifference = attackResult.attackerRoll - attackResult.defenderRoll;

        let endMessage = '';

        if (resultDifference > 0) {
            const isDead = this.damagePlayer(turnDefender.player, resultDifference);

            if (isDead) {
                endMessage = `${turnAttacker.player.name} remporte le combat!`;
                this.increaseScore(roomInfo, turnAttacker.player);
                roomInfo.emitToCombat(SocketEvent.combatInfo, endMessage);
                this.eventEmitter.emit(GameEvents.PlayerDied, { player: turnDefender.player.id, room: roomInfo.id } as GameIds);
            } else {
                roomInfo.emitToCombat(SocketEvent.combatInfo, `${turnAttacker.player.name} attaque ${turnDefender.player.name} et réussit!`);
            }
        } else {
            const failedMessage = `${turnAttacker.player.name} attaque ${turnDefender.player.name}, mais ${turnDefender.player.name} se défend!`;
            roomInfo.emitToCombat(SocketEvent.combatInfo, failedMessage);
        }

        return endMessage;
    }

    private calculateAttack(roomInfo: RoomInfo, attackerData: PlayerData, defenderData: PlayerData): AttackResult {
        const attackDiceSidess = attackerData.player.attributes.d4 === DiceOption.ATTACK ? DiceSides.D4 : DiceSides.D6;
        const defendDiceSidess = defenderData.player.attributes.d4 === DiceOption.DEFENSE ? DiceSides.D4 : DiceSides.D6;

        let attackerBonus = roomInfo.getBoardTile(attackerData.coords.current).type === TileType.ICE ? ICE_DEBUFF : 0;
        let defenderBonus = roomInfo.getBoardTile(defenderData.coords.current).type === TileType.ICE ? ICE_DEBUFF : 0;

        attackerBonus += attackerData.player.attributes.attack;
        defenderBonus += defenderData.player.attributes.defense;

        const attackerRoll = this.rollDie(attackDiceSidess, attackerBonus, roomInfo.isDebug);
        const defenderRoll = this.rollDie(defendDiceSidess, defenderBonus, roomInfo.isDebug);

        const attackResult = { attackerRoll, defenderRoll } as AttackResult;
        this.emitDiceResults(roomInfo, attackResult);

        return attackResult;
    }

    private rollDie(faces: DiceSides, bonus: number, isDebug: boolean = false): number {
        return isDebug ? faces + bonus : Math.ceil(Math.random() * faces) + bonus;
    }

    private damagePlayer(player: Player, amount: number): boolean {
        player.attributes.health = Math.max(player.attributes.health - amount, 0);
        return player.attributes.health === 0;
    }

    private increaseScore(roomInfo: RoomInfo, player: Player) {
        player.score++;
        roomInfo.emitToRoom(SocketEvent.scoreIncreased, player.name);

        if (player.score >= WINNING_SCORE) {
            roomInfo.winner = player.id;
        }
    }

    private emitDiceResults(roomInfo: RoomInfo, diceResults: AttackResult): void {
        const isAttackerInitiator = this.isTurnAttackerCombatInitiator(roomInfo);

        const clientDiceResults = {
            attackerRoll: isAttackerInitiator ? diceResults.attackerRoll : diceResults.defenderRoll,
            defenderRoll: !isAttackerInitiator ? diceResults.attackerRoll : diceResults.defenderRoll,
        } as AttackResult;

        roomInfo.emitToCombat(SocketEvent.updateDiceResults, clientDiceResults);
    }

    private isTurnAttackerCombatInitiator(roomInfo: RoomInfo) {
        return roomInfo.currentAttacker === 0;
    }
}
