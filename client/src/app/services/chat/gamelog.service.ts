import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export enum GameLogEventType {
    TurnStart = 'turnStart',
    CombatStart = 'combatStart',
    CombatEnd = 'combatEnd',
    DoorAction = 'doorAction',
    DebugMode = 'debugMode',
    PlayerLeave = 'playerLeave',
    GameEnd = 'gameEnd',
    PlayerAttack = 'playerAttack',
    EscapeAttempt = 'escapeAttempt',
    PlayerMove = 'playerMove',
    PlayerJoin = 'playerJoin',
    GameStart = 'gameStart',
    TurnChange = 'turnChange',
    System = 'system',
    FlagCaptured = 'flagCaptured',
    ItemPickup = 'itemPickup',
}
export interface GameLogEntry {
    content: string;
    author?: string;
    eventType: GameLogEventType;
    playersInvolved?: string[];
    timestamp?: string;
    actionDetail?: 'opened' | 'closed' | 'pickedUp' | 'dropped' | string;
    itemName?: string;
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
