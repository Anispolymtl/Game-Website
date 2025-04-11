import { Injectable } from '@angular/core';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameLogEventType, TileType } from '@common/constants';
import { CombatResponse, GameLogEntry, Log, Player, PlayerLeftResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

// Définir la constante de points requis pour gagner
const WINNING_SCORE = 3;

interface TileUpdateData {
    type: number;
    coords: { x: number; y: number };
}

interface EvadeData {
    player: string;
    success?: boolean;
}

@Injectable({
    providedIn: 'root',
})
export class GameLogManagerService {
    constructor(
        private gameLogService: GameLogService,
        private socketService: SocketClientService,
        private playerService: PlayerService,
    ) {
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

    private logGameEnd(winner: Player): void {
        this.createLog({
            content: `Fin de partie. ${winner.name} remporte la victoire!`,
            eventType: GameLogEventType.GameEnd,
            playersInvolved: [winner.name],
        });
    }

    private setupSocketListeners(): void {
        this.socketService.on<{ player: string; itemType: string; itemName: string }>(SocketEvent.itemPickedUp, (data) => {
            if (!data || data.itemType === '0') return;

            this.createLog({
                content: `${data.player} a ramassé ${data.itemName || 'un item'}`,
                eventType: GameLogEventType.ItemPickup,
                playersInvolved: [data.player],
                itemName: data.itemType,
            });
        });

        this.socketService.on<string>(SocketEvent.nextTurn, (playerName: string) => {
            if (!playerName) return;
            this.createLog({
                content: `Début du tour de ${playerName}`,
                eventType: GameLogEventType.TurnStart,
                playersInvolved: [playerName],
            });
        });

        this.socketService.on<CombatResponse>(SocketEvent.combatStarted, (data) => {
            if (!data?.attacker || !data?.defender) return;
            this.createLog({
                content: `Un combat a commencé entre ${data.attacker.name} et ${data.defender.name}!`,
                eventType: GameLogEventType.CombatStart,
                author: 'Combat',
                playersInvolved: [data.attacker.name, data.defender.name],
            });
        });

        this.socketService.on<EvadeData>(SocketEvent.evadeAttempt, (data) => {
            if (!data?.player) return;

            const success = data.success ? 'réussit' : 'échoue';
            this.createLog({
                content: `${data.player} tente de s'évader et ${success}!`,
                eventType: GameLogEventType.EscapeAttempt,
                author: 'Combat',
                playersInvolved: [data.player],
            });
        });

        this.socketService.on<TileUpdateData>(SocketEvent.updateTileType, (data) => {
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
        });

        this.socketService.on<boolean>(SocketEvent.updateDebugMode, (isEnabled) => {
            const debugEnabled = Boolean(isEnabled);
            const organizer = this.playerService.getPlayerList.find((player) => player.isOrganizer);
            const organizerName = organizer ? organizer.name : "L'organisateur";

            this.createLog({
                content: `${organizerName} a ${debugEnabled ? 'activé' : 'désactivé'} le mode débogage`,
                eventType: GameLogEventType.DebugMode,
                playersInvolved: organizer ? [organizerName] : [],
            });
        });

        this.socketService.on<PlayerLeftResponse>(SocketEvent.playerLeft, (data) => {
            if (!data?.name) return;

            this.createLog({
                content: `${data.name} a abandonné la partie`,
                eventType: GameLogEventType.PlayerLeave,
                playersInvolved: [data.name],
            });

            const winnerPlayer = this.playerService.getPlayerList.find((p) => p.score >= WINNING_SCORE);
            if (winnerPlayer) {
                this.logGameEnd(winnerPlayer);
            }
        });

        this.socketService.on<{ isFinished?: boolean; playerList?: Player[] }>(SocketEvent.startGame, (data) => {
            if (!data?.isFinished) return;

            const winner = data.playerList?.find((p) => p.score >= WINNING_SCORE);
            if (winner) {
                this.logGameEnd(winner);
            }
        });

        this.socketService.on<string>(SocketEvent.combatInfo, (message) => {
            if (!message) return;

            const playerMatches = [...this.playerService.getPlayerList].filter((name) => message.includes(name.name)).map((player) => player.name);

            const formattedMessage = this.formatCombatMessage(message, playerMatches);

            this.createLog({
                content: formattedMessage,
                eventType: GameLogEventType.PlayerAttack,
                author: 'Combat',
                playersInvolved: playerMatches.length > 0 ? playerMatches : undefined,
            });
        });

        this.socketService.on<string | { winner?: Player }>(SocketEvent.combatDone, (data) => {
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

            // Vérifier si le joueur a suffisamment de points pour gagner la partie
            const potentialWinner = this.playerService.getPlayerList.find((p) => p.name === winnerName && p.score >= WINNING_SCORE);

            if (potentialWinner) {
                this.logGameEnd(potentialWinner);
            }
        });

        this.socketService.on<Log>(SocketEvent.kickedFromGame, (kickedLog) => {
            const winnerMatch = kickedLog.title.match(/(.+) remporte la partie!/);
            if (winnerMatch && winnerMatch[1]) {
                const winnerName = winnerMatch[1];
                const winner = this.playerService.getPlayerList.find((p) => p.name === winnerName);
                if (winner) {
                    this.logGameEnd(winner);
                }
            }
        });
    }

    private formatCombatMessage(message: string, playerMatches: string[]): string {
        let formattedMessage = message;

        if (message.includes('évite votre attaque')) {
            const target = playerMatches.find((name) => message.includes(`${name} évite`));
            const attacker = this.gameLogService.getPlayerName();
            if (target && attacker) {
                formattedMessage = `${target} évite l'attaque lancée par ${attacker}`;
            }
        } else if (message.includes('vous attaque et réussit')) {
            const attacker = playerMatches.find((name) => message.includes(`${name} vous attaque`));
            const target = this.gameLogService.getPlayerName();
            if (attacker && target) {
                formattedMessage = `${attacker} réussit son attaque contre ${target}`;
            }
        } else if (message.includes('manque son coup')) {
            const attacker = playerMatches.find((name) => message.includes(`${name} vous attaque`));
            const target = this.gameLogService.getPlayerName();
            if (attacker && target) {
                formattedMessage = `${attacker} attaque ${target} mais manque son coup`;
            }
        } else if (message.includes('Votre attaque contre')) {
            const attacker = this.gameLogService.getPlayerName();
            const target = playerMatches.find((name) => message.includes(`contre ${name}`));
            if (attacker && target) {
                formattedMessage = `${attacker} frappe avec succès ${target}`;
            }
        } else if (message.includes('remportez le combat')) {
            const currentPlayer = this.gameLogService.getPlayerName();
            formattedMessage = `${currentPlayer} remporte le combat!`;
        } else if (message.includes('perdu le combat')) {
            const currentPlayer = this.gameLogService.getPlayerName();
            formattedMessage = `${currentPlayer} a perdu le combat`;
        }

        return formattedMessage;
    }
}
