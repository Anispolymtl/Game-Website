import { RoomInfo } from '@app-server/classes/room-info/room-info';
import {
    COMBAT_TURN_INTERMISSION_SEC,
    EVADE_CHANCE, EVADE_COMBAT_TURN_TIME_SEC,
    ICE_DEBUFF,
    NON_EVADE_COMBAT_TURN_TIME_SEC,
} from '@app-server/constants/constants';
import { GameEvents } from '@app-server/constants/enums';
import { GameIds, PlayerData } from '@app-server/constants/interfaces';
import { ItemService } from '@app-server/services/item/item.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { WINNING_SCORE } from '@common/constants';
import { CombatOption, DiceOption, DiceSides, GameMode, TileType } from '@common/enums';
import { AttackResult, CombatDone, CombatResponse, Player, PlayerAttributes } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CombatService {
    constructor(
        private readonly roomService: RoomStateService,
        private readonly eventEmitter: EventEmitter2,
        private readonly itemService: ItemService,
    ) {}

    startCombat(roomId: string, attackerId: string, defenderId: string): void {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const attacker = roomInfo.getPlayer(attackerId);
        const defender = roomInfo.getPlayer(defenderId);

        if (roomInfo.gameMode === GameMode.CTF && attacker.team === defender.team) {
            roomInfo.emitToPlayer(SocketEvent.CombatInfo, 'Impossible d\'attaquer un joueur de votre équipe!', attackerId);
            return;
        } else {
            attacker.isInCombat = true;
            defender.isInCombat = true;

            this.itemService.handleCondItemEffect(attacker, defender, true);

            this.resetAttributes(attacker.attributes, defender.attributes);

            roomInfo.combatOrder = [attacker.id, defender.id];
            roomInfo.currentAttacker = attacker.attributes.speed >= defender.attributes.speed ? 0 : 1;
            roomInfo.timer.savePrimary();

            roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, attacker, attackerId);
            roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, defender, defenderId);
            roomInfo.emitToCombat(SocketEvent.CombatStarted, { attacker, defender } as CombatResponse);

            this.initiateAttack(roomInfo);
        }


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

    combattantLeft(roomInfo: RoomInfo, leavingPlayer: Player): void {
        const winnerId = roomInfo.combatOrder.find((playerId: string) => playerId !== leavingPlayer.id);
        const winner = roomInfo.getPlayer(winnerId);

        const combatEndMessage: CombatDone = {message: `${leavingPlayer.name} a quitté le jeu, ${winner.name} remporte la partie!`};

        roomInfo.emitToPlayer(SocketEvent.CombatInfo, combatEndMessage, winnerId);
        leavingPlayer.isInCombat = false;
        winner.isInCombat = false;
        this.increaseScore(roomInfo, winner);

        roomInfo.timer.setSecondary(() => {
            this.finishCombat(roomInfo, combatEndMessage);
        }, COMBAT_TURN_INTERMISSION_SEC, [winner.id]);
    }

    private resetAttributes(attackerAttr: PlayerAttributes, defenderAttr: PlayerAttributes): void {
        attackerAttr.evade = 2;
        defenderAttr.evade = 2;

        attackerAttr.health = attackerAttr.maxHealth;
        defenderAttr.health = defenderAttr.maxHealth;
    }

    private initiateAttack(roomInfo: RoomInfo): void {
        const turnAttackerId = roomInfo.combatOrder[roomInfo.currentAttacker];
        const timerDelay = roomInfo.getPlayerAttributes(turnAttackerId).evade > 0 ? EVADE_COMBAT_TURN_TIME_SEC : NON_EVADE_COMBAT_TURN_TIME_SEC;
        roomInfo.emitToPlayer(SocketEvent.BeginAttackTurn, null, turnAttackerId);

        roomInfo.timer.setSecondary((combatOption: CombatOption) => {
            this.combatLoop(roomInfo, combatOption);
        }, timerDelay, roomInfo.combatOrder, CombatOption.ATTACK);
    }

    private combatLoop(roomInfo: RoomInfo, combatOption: CombatOption): void {
        const combatDoneMessage: CombatDone = this.combatTurn(roomInfo, combatOption);

        roomInfo.timer.setSecondary(() => {
            if (!combatDoneMessage) {
                roomInfo.currentAttacker++;
                roomInfo.currentAttacker %= roomInfo.combatOrder.length;
                this.initiateAttack(roomInfo);
            } else {
                this.finishCombat(roomInfo, combatDoneMessage);
            }
        }, COMBAT_TURN_INTERMISSION_SEC, roomInfo.combatOrder);
    }

    private finishCombat(roomInfo: RoomInfo, message: CombatDone): void {
        roomInfo.emitToCombat(SocketEvent.CombatDone, message);
        const attacker = roomInfo.getPlayer(roomInfo.combatOrder[0]);
        const defender = roomInfo.getPlayer(roomInfo.combatOrder[1]);
        this.resetAttributes(attacker.attributes, defender.attributes);
        roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, attacker, attacker.id);
        roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, defender, defender.id);
        delete roomInfo.combatOrder;
        delete roomInfo.currentAttacker;
        roomInfo.timer.loadPrimary();
        this.eventEmitter.emit(GameEvents.SendData, { player: roomInfo.turnOrder[roomInfo.currentTurn], room: roomInfo.id });
    }

    private combatTurn(roomInfo: RoomInfo, combatOption: CombatOption): CombatDone {
        const turnAttackerId = roomInfo.combatOrder[roomInfo.currentAttacker];
        const turnAttacker = roomInfo.getPlayer(turnAttackerId);
        let combatEndMessage: CombatDone;

        if (combatOption === CombatOption.EVADE && turnAttacker.attributes.evade > 0) {
            combatEndMessage = this.evade(roomInfo);
        } else {
            combatEndMessage = this.attack(roomInfo);
        }

        const attacker = roomInfo.getPlayer(roomInfo.combatOrder[0]);
        const defender = roomInfo.getPlayer(roomInfo.combatOrder[1]);

        if (combatEndMessage) {
            attacker.isInCombat = false;
            defender.isInCombat = false;
        }


        roomInfo.emitToCombat(SocketEvent.UpdateCombatants, {
            attacker,
            defender,
        } as CombatResponse);

        return combatEndMessage;
    }

    private evade(roomInfo: RoomInfo): CombatDone {
        const turnDefenderIndex = roomInfo.currentAttacker === 0 ? 1 : 0;
        const turnAttacker = roomInfo.getPlayer(roomInfo.combatOrder[roomInfo.currentAttacker]);
        const turnDefender = roomInfo.getPlayer(roomInfo.combatOrder[turnDefenderIndex]);

        const isEvaded = Math.random() < EVADE_CHANCE;

        let evadedPlayer: CombatDone;

        if (!isEvaded) {
            turnAttacker.attributes.evade--;
            roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, turnAttacker, turnAttacker.id);
            this.emitEvadeFailedMessage(roomInfo, turnAttacker, turnDefender);
        } else {
            this.emitEvadeSuccessMessage(roomInfo, turnAttacker, turnDefender);
            evadedPlayer = { evaded: turnAttacker.name };
        }

        return evadedPlayer;
    }

    private attack(roomInfo: RoomInfo): CombatDone {
        const turnDefenderIndex = roomInfo.currentAttacker === 0 ? 1 : 0;
        const turnAttacker = roomInfo.getPlayerData(roomInfo.combatOrder[roomInfo.currentAttacker]);
        const turnDefender = roomInfo.getPlayerData(roomInfo.combatOrder[turnDefenderIndex]);

        const attackResult = this.calculateAttack(roomInfo, turnAttacker, turnDefender);
        const resultDifference = attackResult.attackerRoll - attackResult.defenderRoll;

        let combatDone: CombatDone;

        if (resultDifference > 0) {
            const isDead = this.damagePlayer(turnDefender.player, resultDifference);

            if (isDead) {
                combatDone = { winner: turnAttacker.player.name };
                this.increaseScore(roomInfo, turnAttacker.player);
                this.emitCombatEndMessage(roomInfo, turnAttacker.player, turnDefender.player);
                turnAttacker.player.isWinner = true;
                this.eventEmitter.emit(GameEvents.PlayerDied, { player: turnDefender.player.id, room: roomInfo.id } as GameIds);
            } else {
                this.emitAttackSuccessMessage(roomInfo, turnAttacker.player, turnDefender.player);
            }
        } else {
            this.emitAttackFailedMessage(roomInfo, turnAttacker.player, turnDefender.player);
        }

        return combatDone;
    }

    private calculateAttack(roomInfo: RoomInfo, attackerData: PlayerData, defenderData: PlayerData): AttackResult {
        const attackDiceSidess = attackerData.player.attributes.d4 === DiceOption.ATTACK ? DiceSides.D4 : DiceSides.D6;
        const defendDiceSidess = defenderData.player.attributes.d4 === DiceOption.DEFENSE ? DiceSides.D4 : DiceSides.D6;
        const attackerHasDebuffImmunity = this.itemService.handleFUNCTION2ItemEffect(roomInfo, attackerData.player.id);
        const defenderHasDebuffImmunity = this.itemService.handleFUNCTION2ItemEffect(roomInfo, defenderData.player.id);
        let attackerBonus = 0;
        let defenderBonus = 0;

        if (!attackerHasDebuffImmunity) {
            attackerBonus = roomInfo.getBoardTile(attackerData.coords.current).type === TileType.ICE ? ICE_DEBUFF : 0;
        }
        if (!defenderHasDebuffImmunity) {
            defenderBonus = roomInfo.getBoardTile(defenderData.coords.current).type === TileType.ICE ? ICE_DEBUFF : 0;
        }

        attackerBonus += attackerData.player.attributes.attack;
        defenderBonus += defenderData.player.attributes.defense;

        const attackerRoll = this.rollDie(attackDiceSidess, attackerBonus, roomInfo.isDebug, DiceOption.ATTACK);
        const defenderRoll = this.rollDie(defendDiceSidess, defenderBonus, roomInfo.isDebug, DiceOption.DEFENSE);

        const attackResult = { attackerRoll, defenderRoll } as AttackResult;
        this.emitDiceResults(roomInfo, attackResult);

        return attackResult;
    }

    private rollDie(faces: DiceSides, bonus: number, isDebug: boolean = false, diceOption?: DiceOption): number {
        if (isDebug && diceOption) {
            return diceOption === DiceOption.ATTACK ? faces + bonus : 1 + bonus;
        }
        return Math.ceil(Math.random() * faces) + bonus;
    }

    private damagePlayer(player: Player, amount: number): boolean {
        player.attributes.health = Math.max(player.attributes.health - amount, 0);
        return player.attributes.health === 0;
    }

    private increaseScore(roomInfo: RoomInfo, player: Player): void {
        player.score++;
        roomInfo.emitToRoom(SocketEvent.ScoreIncreased, player.name);
        if (roomInfo.gameMode !== GameMode.NORMAL) {
            return;
        }

        if (player.score >= WINNING_SCORE && roomInfo.gameMode === GameMode.NORMAL) {
            roomInfo.winner = player.id;
        }
    }

    private emitDiceResults(roomInfo: RoomInfo, diceResults: AttackResult): void {
        const isAttackerInitiator = this.isTurnAttackerCombatInitiator(roomInfo);

        const clientDiceResults = {
            attackerRoll: isAttackerInitiator ? diceResults.attackerRoll : diceResults.defenderRoll,
            defenderRoll: !isAttackerInitiator ? diceResults.attackerRoll : diceResults.defenderRoll,
        } as AttackResult;

        roomInfo.emitToCombat(SocketEvent.UpdateDiceResults, clientDiceResults);
    }

    private isTurnAttackerCombatInitiator(roomInfo: RoomInfo): boolean {
        return roomInfo.currentAttacker === 0;
    }

    private emitAttackSuccessMessage(roomInfo: RoomInfo, turnAttacker: Player, turnDefender: Player): void {
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, `Votre attaque contre ${turnDefender.name} a réussit!`, turnAttacker.id);
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, `${turnAttacker.name} vous attaque et réussit!`, turnDefender.id);
    }

    private emitAttackFailedMessage(roomInfo: RoomInfo, turnAttacker: Player, turnDefender: Player): void {
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, `${turnDefender.name} évite votre attaque!`, turnAttacker.id);
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, `${turnAttacker.name} vous attaque, mais il manque son coup!`, turnDefender.id);
    }

    private emitEvadeSuccessMessage(roomInfo: RoomInfo, turnAttacker: Player, turnDefender: Player): void {
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, 'Votre tentative d\'évasion réussit!', turnAttacker.id);
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, `${turnAttacker.name} s'évade!`, turnDefender.id);
    }

    private emitEvadeFailedMessage(roomInfo: RoomInfo, turnAttacker: Player, turnDefender: Player): void {
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, 'Votre tentative d\'évasion échoue!', turnAttacker.id);
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, `${turnAttacker.name} tente s'évader, mais échoue!`, turnDefender.id);
    }

    private emitCombatEndMessage(roomInfo: RoomInfo, turnAttacker: Player, turnDefender: Player): void {
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, 'Vous remportez le combat! :)))))', turnAttacker.id);
        roomInfo.emitToPlayer(SocketEvent.CombatInfo, 'Vous avez perdu le combat! :(((((', turnDefender.id);
    }
}
