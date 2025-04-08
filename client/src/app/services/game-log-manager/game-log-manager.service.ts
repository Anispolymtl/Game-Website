import { Injectable } from '@angular/core';
import { GameLogEntry, GameLogEventType, GameLogService } from '@app/services/chat/gamelog.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { TileType } from '@common/constants';
import { CombatResponse, Player, PlayerLeftResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

interface TileUpdateData {
    [key: string]: unknown;
    type: number;
    coords: { x: number; y: number };
}

interface EvadeData {
    [key: string]: unknown;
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

    private setupSocketListeners(): void {
        this.socketService.on<string>(SocketEvent.nextTurn, (playerName: string) => {
            if (!playerName || typeof playerName !== 'string') return;
            this.createLog({
                content: `Début du tour de ${playerName}`,
                eventType: GameLogEventType.TurnStart,
                playersInvolved: [playerName],
            });
        });

        this.socketService.on<{ player: string }>(SocketEvent.beginTurn, (data) => {
            if (!data || !data.player) return;
            this.createLog({
                content: `Début du tour de ${data.player}`,
                eventType: GameLogEventType.TurnStart,
                playersInvolved: [data.player],
            });
        });

        this.socketService.on<CombatResponse>(SocketEvent.combatStarted, (data) => {
            if (!data || !data.attacker || !data.defender) return;
            this.createLog({
                content: `Un combat a commencé entre ${data.attacker.name} et ${data.defender.name}!`,
                eventType: GameLogEventType.CombatStart,
                author: 'Combat',
                playersInvolved: [data.attacker.name, data.defender.name],
            });
        });

        this.socketService.on<{ winner: Player; loser: Player }>(SocketEvent.combatDone, (data) => {
            if (!data || !data.winner || !data.loser) return;
            this.createLog({
                content: `${data.winner.name} triomphe sur ${data.loser.name} en combat!`,
                eventType: GameLogEventType.CombatEnd,
                author: 'Combat',
                playersInvolved: [data.winner.name, data.loser.name],
            });
        });

        this.socketService.on<{ attacker: Player; defender: Player; attackRoll?: number; defenseRoll?: number; damage?: number }>(
            SocketEvent.attackAttempt,
            (data) => {
                if (!data || !data.attacker || !data.defender) return;

                const attackRoll = data.attackRoll || 0;
                const defenseRoll = data.defenseRoll || 0;
                const damage = data.damage || 0;

                this.createLog({
                    content: `${data.attacker.name} attaque ${data.defender.name} (${attackRoll} vs ${defenseRoll}) et inflige ${damage} points de dégâts!`,
                    eventType: GameLogEventType.PlayerAttack,
                    author: 'Combat',
                    playersInvolved: [data.attacker.name, data.defender.name],
                });
            },
        );

        this.socketService.on<EvadeData>(SocketEvent.evadeAttempt, (data) => {
            if (!data || !data.player) return;

            const success = data.success ? 'réussit' : 'échoue';
            this.createLog({
                content: `${data.player} tente de s'évader et ${success}!`,
                eventType: GameLogEventType.EscapeAttempt,
                author: 'Combat',
                playersInvolved: [data.player],
            });
        });

        this.socketService.on<TileUpdateData>(SocketEvent.updateTileType, (data) => {
            if (!data || !data.coords || !data.type) return;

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
            // Log pour debug dans la console
            console.log('Événement updateDebugMode reçu:', isEnabled);

            // Ne pas rejeter les valeurs non booléennes, coercition à un booléen
            const debugEnabled = Boolean(isEnabled);

            const organizer = this.playerService.getPlayerList.find((player) => player.isOrganizer);
            const organizerName = organizer ? organizer.name : "L'organisateur";

            const status = debugEnabled ? 'a activé' : 'a désactivé';
            const message = `${organizerName} ${status} le mode débogage`;

            // Créer un log avec l'organisateur dans playersInvolved
            this.createLog({
                content: message,
                eventType: GameLogEventType.DebugMode,
                playersInvolved: organizer ? [organizerName] : [], // Seul l'admin verra ce log dans "Mes logs"
            });

            // Également afficher dans la console pour debug
            console.log('Log créé:', message);
        });

        this.socketService.on<PlayerLeftResponse>(SocketEvent.playerLeft, (data) => {
            if (!data) return;

            if (data.name) {
                this.createLog({
                    content: `${data.name} a abandonné la partie`,
                    eventType: GameLogEventType.PlayerLeave,
                    playersInvolved: [data.name],
                });
            }

            const winnerPlayer = this.playerService.getPlayerList.find((p) => p.isWinner);
            if (winnerPlayer) {
                this.createLog({
                    content: `Fin de partie. ${winnerPlayer.name} remporte la victoire!`,
                    eventType: GameLogEventType.GameEnd,
                    playersInvolved: [winnerPlayer.name],
                });
            }
        });

        this.socketService.on<{ isFinished?: boolean; playerList?: Player[] }>(SocketEvent.startGame, (data) => {
            if (!data || !data.isFinished) return;

            const winner = data.playerList?.find((p) => p.isWinner);
            if (winner) {
                this.createLog({
                    content: `Fin de partie. ${winner.name} remporte la victoire!`,
                    eventType: GameLogEventType.GameEnd,
                    playersInvolved: [winner.name],
                });
            }
        });

        this.socketService.on<string>(SocketEvent.combatInfo, (message) => {
            if (!message || typeof message !== 'string') return;

            const playerMatches = [...this.playerService.getPlayerList].filter((name) => message.includes(name.name)).map((player) => player.name);

            const formattedMessage = this.formatCombatMessage(message, playerMatches);

            this.createLog({
                content: formattedMessage,
                eventType: GameLogEventType.PlayerAttack,
                author: 'Combat',
                playersInvolved: playerMatches.length > 0 ? playerMatches : undefined,
            });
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
        }

        return formattedMessage;
    }
}
