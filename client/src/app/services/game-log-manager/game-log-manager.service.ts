import { inject, Injectable } from '@angular/core';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameLogEventType, TileType } from '@common/enums';
import { AttackResult, CombatResponse, EvadeData, GameLogEntry, GameWinner, Player, PlayerLeftResponse, TileUpdateData } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

@Injectable({
    providedIn: 'root',
})
export class GameLogManagerService {
    private readonly gameLogService: GameLogService;
    private readonly socketService: SocketClientService;
    private readonly playerService: PlayerService;
    private latestDiceResults: AttackResult | null = null;

    constructor() {
        this.gameLogService = inject(GameLogService);
        this.socketService = inject(SocketClientService);
        this.playerService = inject(PlayerService);
        this.setupSocketListeners();
    }

    setCurrentPlayerName(name: string): void {
        this.gameLogService.setPlayerName(name);
    }

    private createLog(logEntryData: Partial<GameLogEntry>): void {
        const defaultValues: GameLogEntry = {
            content: '',
            author: 'Système',
            eventType: GameLogEventType.System,
            playersInvolved: [],
            timestamp: new Date().toLocaleTimeString('fr-FR'),
        };

        const logEntry = { ...defaultValues, ...logEntryData };
        this.gameLogService.addLogEntry(logEntry);
    }

    private logPlayerGameEnd(winner: string, playersListText?: string): void {
        const content = playersListText
            ? `Fin de partie. ${winner} remporte la victoire! ${playersListText}`
            : `Fin de partie. ${winner} remporte la victoire!`;

        this.createLog({
            content,
            eventType: GameLogEventType.GameEnd,
            playersInvolved: [winner],
        });
    }

    private logTeamGameEnd(winner: string, playersListText?: string): void {
        const content = playersListText
            ? `Fin de partie. L'équipe ${winner} remporte la victoire! ${playersListText}`
            : `Fin de partie. L'équipe ${winner} remporte la victoire!`;

        this.createLog({
            content,
            eventType: GameLogEventType.GameEnd,
            playersInvolved: [winner],
        });
    }

    private setupSocketListeners(): void {
        this.socketService.on(SocketEvent.ItemPickedUp, this.itemPickedUpListener);
        this.socketService.on(SocketEvent.NextTurn, this.nextTurnListener);
        this.socketService.on(SocketEvent.CombatStarted, this.combatStartedListener);
        this.socketService.on(SocketEvent.EvadeAttempt, this.evadeAttemptListener);
        this.socketService.on(SocketEvent.UpdateTileType, this.updateTileTypeListener);
        this.socketService.on(SocketEvent.UpdateDebugMode, this.updateDebugModeListener);
        this.socketService.on(SocketEvent.PlayerLeft, this.playerLeftListener);
        this.socketService.on(SocketEvent.GameWinner, this.endGameListener);
        this.socketService.on(SocketEvent.CombatInfo, this.combatInfoListener);
        this.socketService.on(SocketEvent.CombatDone, this.combatDoneListener);
        this.socketService.on(SocketEvent.UpdateDiceResults, this.updateDiceResultsListener);
    }

    private updateDiceResultsListener = (diceResults: AttackResult) => {
        this.latestDiceResults = diceResults;
    };

    private formatCombatMessage(message: string, playerMatches: string[]): string {
        let formattedMessage = message;

        if (this.isAttackMessage(message)) {
            formattedMessage = this.formatAttackMessage(message, playerMatches);
        } else if (this.isCombatResultMessage(message)) {
            formattedMessage = this.formatCombatResultMessage(message);
        }

        this.latestDiceResults = null;

        return formattedMessage;
    }

    private isAttackMessage(message: string): boolean {
        return (
            message.includes('évite votre attaque') ||
            message.includes('vous attaque et réussit') ||
            message.includes('manque son coup') ||
            message.includes('Votre attaque contre')
        );
    }

    private isCombatResultMessage(message: string): boolean {
        return message.includes('remportez le combat') || message.includes('perdu le combat');
    }

    private formatAttackMessage(message: string, playerMatches: string[]): string {
        const diceInfo = this.latestDiceResults
            ? ` (Attaque: ${this.latestDiceResults.attackerRoll}, Défense: ${this.latestDiceResults.defenderRoll})`
            : '';

        if (message.includes('évite votre attaque')) {
            const target = playerMatches.find((name) => message.includes(`${name} évite`));
            const attacker = this.gameLogService.getPlayerName();
            if (target && attacker) {
                return `${target} évite l'attaque lancée par ${attacker}${diceInfo}`;
            }
        } else if (message.includes('vous attaque et réussit')) {
            const attacker = playerMatches.find((name) => message.includes(`${name} vous attaque`));
            const target = this.gameLogService.getPlayerName();
            if (attacker && target) {
                return `${attacker} réussit son attaque contre ${target}${diceInfo}`;
            }
        } else if (message.includes('manque son coup')) {
            const attacker = playerMatches.find((name) => message.includes(`${name} vous attaque`));
            const target = this.gameLogService.getPlayerName();
            if (attacker && target) {
                return `${attacker} attaque ${target} mais manque son coup${diceInfo}`;
            }
        } else if (message.includes('Votre attaque contre')) {
            const attacker = this.gameLogService.getPlayerName();
            const target = playerMatches.find((name) => message.includes(`contre ${name}`));
            if (attacker && target) {
                return `${attacker} frappe avec succès ${target}${diceInfo}`;
            }
        }

        return message;
    }

    private formatCombatResultMessage(message: string): string {
        if (message.includes('remportez le combat')) {
            const currentPlayer = this.gameLogService.getPlayerName();
            return `${currentPlayer} remporte le combat!`;
        } else if (message.includes('perdu le combat')) {
            const currentPlayer = this.gameLogService.getPlayerName();
            return `${currentPlayer} a perdu le combat`;
        }
        return message;
    }

    private itemPickedUpListener = (data: { player: string; itemType: string; itemName: string }) => {
        if (!data || data.itemType === '0') return;

        this.createLog({
            content: `${data.player} a ramassé ${data.itemName || 'un item'}`,
            eventType: GameLogEventType.ItemPickup,
            playersInvolved: [data.player],
            itemName: data.itemType,
        });
    };

    private nextTurnListener = (playerName: string) => {
        if (!playerName) return;
        this.createLog({
            content: `Début du tour de ${playerName}`,
            eventType: GameLogEventType.TurnStart,
            playersInvolved: [playerName],
        });
    };

    private combatStartedListener = (data: CombatResponse) => {
        if (!data?.attacker || !data?.defender) return;
        this.createLog({
            content: `Un combat a commencé entre ${data.attacker.name} et ${data.defender.name}!`,
            eventType: GameLogEventType.CombatStart,
            author: 'Combat',
            playersInvolved: [data.attacker.name, data.defender.name],
        });
    };

    private evadeAttemptListener = (data: EvadeData) => {
        if (!data?.player) return;

        const success = data.success ? 'réussit' : 'échoue';
        this.createLog({
            content: `${data.player} tente de s'évader et ${success}!`,
            eventType: GameLogEventType.EscapeAttempt,
            author: 'Combat',
            playersInvolved: [data.player],
        });
    };

    private updateTileTypeListener = (data: TileUpdateData) => {
        if (!data?.coords || !data?.type) return;

        if (data.type === TileType.OPENED_DOOR || data.type === TileType.DOOR) {
            const action = data.type === TileType.OPENED_DOOR ? 'ouverte' : 'fermée';
            const activePlayer = this.playerService.getPlayerList.find((player) => player.isPlaying);
            const playerName = activePlayer ? activePlayer.name : 'Un joueur';

            this.createLog({
                content: `Une porte a été ${action} par ${playerName}`,
                eventType: GameLogEventType.DoorAction,
                playersInvolved: activePlayer ? [activePlayer.name] : undefined,
                actionDetail: data.type === TileType.OPENED_DOOR ? 'opened' : 'closed',
            });
        }
    };

    private updateDebugModeListener = (isEnabled: boolean) => {
        const debugEnabled = Boolean(isEnabled);
        const organizer = this.playerService.getPlayerList.find((player) => player.isOrganizer);
        const organizerName = organizer ? organizer.name : "L'organisateur";

        this.createLog({
            content: `${organizerName} a ${debugEnabled ? 'activé' : 'désactivé'} le mode débogage`,
            eventType: GameLogEventType.DebugMode,
            playersInvolved: organizer ? [organizerName] : [],
        });
    };

    private playerLeftListener = (data: PlayerLeftResponse) => {
        if (!data?.name) return;

        this.createLog({
            content: `${data.name} a abandonné la partie`,
            eventType: GameLogEventType.PlayerLeave,
            playersInvolved: [data.name],
        });
    };

    private endGameListener = (gameWinner?: GameWinner) => {
        if (!gameWinner) return;
        const playersList = this.playerService.getPlayerList;
        const playersListText = playersList.length > 0 ? `Joueurs présents : ${playersList.map((p) => p.name).join(', ')}` : '';

        if (gameWinner.name) {
            this.logPlayerGameEnd(gameWinner.name, playersListText);
        } else if (gameWinner.team) {
            this.logTeamGameEnd(gameWinner.team, playersListText);
        }
    };

    private combatInfoListener = (message: string) => {
        if (!message) return;

        const playerMatches = [...this.playerService.getPlayerList].filter((name) => message.includes(name.name)).map((player) => player.name);
        const currentPlayer = this.gameLogService.getPlayerName();

        const formattedMessage = this.formatCombatMessage(message, playerMatches);
        const playersInvolved = [...new Set([...playerMatches, ...this.extractInvolvedPlayers(message, formattedMessage, currentPlayer)])];

        this.createLog({
            content: formattedMessage,
            eventType: GameLogEventType.PlayerAttack,
            author: 'Combat',
            playersInvolved: playersInvolved.length > 0 ? playersInvolved : undefined,
        });
    };

    private extractInvolvedPlayers(originalMessage: string, formattedMessage: string, currentPlayer: string): string[] {
        const involved: string[] = [];

        if (
            originalMessage.includes('vous attaque') ||
            originalMessage.includes('votre attaque') ||
            originalMessage.includes('vous évade') ||
            originalMessage.includes('évite votre') ||
            originalMessage.includes('remportez') ||
            formattedMessage.includes(currentPlayer)
        ) {
            involved.push(currentPlayer);
        }

        return involved;
    }

    private combatDoneListener = (data: string | { winner?: Player }) => {
        let winnerName = '';
        let content = '';

        if (typeof data === 'string') {
            content = data.replace(/\s+\d+$/, '');
            const match = content.match(/^([^\s]+) remporte le combat/);
            winnerName = match?.[1] || '';
        } else {
            winnerName = data?.winner?.name || '';
            content = winnerName ? `${winnerName} remporte le combat!` : '';
        }

        if (!winnerName || !content) return;

        this.createLog({
            content,
            eventType: GameLogEventType.CombatEnd,
            author: 'Combat',
            playersInvolved: [winnerName],
        });
    };
}
