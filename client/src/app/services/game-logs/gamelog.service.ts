import { Injectable } from '@angular/core';
import { ChatFilter } from '@common/enums';
import { GameLogEntry } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameLogService {
    private _logs$ = new BehaviorSubject<GameLogEntry[]>([]);
    private _allLogs: GameLogEntry[];
    private _playerName: string;
    private _isLogTabActive: boolean;
    private _currentFilter: ChatFilter;

    constructor() {
        this._logs$.next([]);
        this._allLogs = [];
        this._playerName = '';
        this._isLogTabActive = false;
        this._currentFilter = ChatFilter.ALL;
    }

    get logs(): Observable<GameLogEntry[]> {
        return this._logs$.asObservable();
    }

    setPlayerName(name: string): void {
        this._playerName = name;
        this.updateFilteredLogs();
    }

    getPlayerName(): string {
        return this._playerName;
    }

    setLogTabActive(active: boolean): void {
        this._isLogTabActive = active;
        this.updateFilteredLogs();
    }

    setFilter(filter: ChatFilter): void {
        this._currentFilter = filter;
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

        this._allLogs = [...this._allLogs, entry];
        this.updateFilteredLogs();
    }

    resetLogs(): void {
        this._allLogs = [];
        this._logs$.next([]);
        this.updateFilteredLogs();
    }

    private updateFilteredLogs(): void {
        let filteredLogs = [...this._allLogs];

        if (this._currentFilter === 'player' && this._playerName) {
            filteredLogs = this.filterLogsByPlayer(filteredLogs);
        }

        if (!this._isLogTabActive) {
            filteredLogs = [];
        }

        this._logs$.next(filteredLogs);
    }

    private filterLogsByPlayer(logs: GameLogEntry[]): GameLogEntry[] {
        return logs.filter((log) => {
            if (log.playersInvolved && log.playersInvolved.length > 0) {
                return log.playersInvolved.some((name) => name === this._playerName);
            }
            return false;
        });
    }
}
