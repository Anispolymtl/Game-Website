import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

// Types d'événements possibles dans les logs de jeu
export enum GameLogEventType {
    // Messages globaux
    TurnStart = 'turnStart', // Début de tour
    CombatStart = 'combatStart', // Début de combat
    CombatEnd = 'combatEnd', // Fin et résultat de combat
    DoorAction = 'doorAction', // Ouverture/fermeture de porte
    DebugMode = 'debugMode', // Activation/désactivation du mode débogage
    PlayerLeave = 'playerLeave', // Abandon de partie
    GameEnd = 'gameEnd', // Fin de partie

    // Messages de combat spécifiques aux joueurs impliqués
    PlayerAttack = 'playerAttack', // Attaque et résultat (jets de dés et calcul)
    EscapeAttempt = 'escapeAttempt', // Tentative d'évasion et résultat

    // Autres (conservés pour compatibilité)
    PlayerMove = 'playerMove',
    PlayerJoin = 'playerJoin',
    GameStart = 'gameStart',
    TurnChange = 'turnChange',
    System = 'system',
}

// Interface pour une entrée de log
export interface GameLogEntry {
    content: string;
    author?: string;
    eventType: GameLogEventType;
    playersInvolved?: string[];
    timestamp?: string;
    actionDetail?: 'opened' | 'closed' | string;
}

@Injectable({
    providedIn: 'root',
})
export class GameLogService {
    private logs$ = new BehaviorSubject<GameLogEntry[]>([]);
    private allLogs: GameLogEntry[] = [];
    private playerName: string = '';
    private isLogTabActive: boolean = false;
    private currentFilter: 'all' | 'player' = 'all';

    get logs(): Observable<GameLogEntry[]> {
        return this.logs$.asObservable();
    }

    setPlayerName(name: string): void {
        this.playerName = name;
        this.updateFilteredLogs();
    }

    getPlayerName(): string {
        return this.playerName;
    }

    setLogTabActive(active: boolean): void {
        this.isLogTabActive = active;
        this.updateFilteredLogs();
    }

    setFilter(filter: 'all' | 'player'): void {
        this.currentFilter = filter;
        this.updateFilteredLogs();
    }

    addLogEntry(entry: GameLogEntry): void {
        if (!entry.content) return;

        if (!entry.timestamp) {
            entry.timestamp = new Date().toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
            });
        }

        this.allLogs = [...this.allLogs, entry];
        this.updateFilteredLogs();
    }

    // Méthode pour vider tous les logs
    clearLogs(): void {
        this.allLogs = [];
        this.updateFilteredLogs();
    }

    resetLogs(): void {
        this.allLogs = [];
        this.logs$.next([]);
    }

    private updateFilteredLogs(): void {
        let filteredLogs = [...this.allLogs];

        if (this.currentFilter === 'player' && this.playerName) {
            filteredLogs = this.filterLogsByPlayer(filteredLogs);
        }

        if (!this.isLogTabActive) {
            filteredLogs = [];
        }

        this.logs$.next(filteredLogs);
    }

    private filterLogsByPlayer(logs: GameLogEntry[]): GameLogEntry[] {
        return logs.filter((log) => {
            if (log.playersInvolved && log.playersInvolved.length > 0) {
                return log.playersInvolved.some((name) => name === this.playerName);
            }
            return false;
        });
    }
}
