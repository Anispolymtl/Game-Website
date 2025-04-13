import { TestBed } from '@angular/core/testing';
import { GameLogEventType } from '@common/enums';
import { GameLogEntry } from '@common/interfaces';
import { GameLogService } from './gamelog.service';

describe('GameLogService', () => {
    const TEST_LOG_COUNT = 3;
    const TEST_YEAR = 2023;
    const TEST_MONTH = 10;
    const TEST_DAY = 30;

    let service: GameLogService;

    const mockLogEntry1: GameLogEntry = {
        content: 'Test log entry 1',
        author: 'System',
        eventType: GameLogEventType.System,
        playersInvolved: ['Player1'],
        timestamp: '12:00:00',
    };

    const mockLogEntry2: GameLogEntry = {
        content: 'Test log entry 2',
        author: 'System',
        eventType: GameLogEventType.System,
        playersInvolved: ['Player2'],
        timestamp: '12:01:00',
    };

    const mockLogEntry3: GameLogEntry = {
        content: 'Test log entry 3',
        author: 'System',
        eventType: GameLogEventType.System,
        playersInvolved: ['Player1', 'Player2'],
        timestamp: '12:02:00',
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [GameLogService],
        });
        service = TestBed.inject(GameLogService);

        service.resetLogs();
        service.setLogTabActive(true);
        service.setFilter('all');
        service.setPlayerName('');
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('setPlayerName', () => {
        it('should set player name', () => {
            service.setPlayerName('Player1');
            expect(service.getPlayerName()).toBe('Player1');
        });

        it('should update filtered logs when player name changes', () => {
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            service.setFilter('player');

            service.setPlayerName('Player1');

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(1);
            expect(currentLogs[0]).toEqual(mockLogEntry1);
        });
    });

    describe('getPlayerName', () => {
        it('should return the current player name', () => {
            service.setPlayerName('TestPlayer');
            expect(service.getPlayerName()).toBe('TestPlayer');
        });

        it('should return empty string when no player name is set', () => {
            expect(service.getPlayerName()).toBe('');
        });
    });

    describe('setLogTabActive', () => {
        it('should update log tab active state to true', () => {
            service.setLogTabActive(true);

            service.addLogEntry(mockLogEntry1);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(1);
        });

        it('should update log tab active state to false and clear visible logs', () => {
            service.addLogEntry(mockLogEntry1);

            service.setLogTabActive(false);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(0);
        });

        it('should restore logs when tab becomes active again', () => {
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            service.setLogTabActive(false);

            let inactiveLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                inactiveLogs = logs;
            });
            expect(inactiveLogs.length).toBe(0);

            service.setLogTabActive(true);

            let activeLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                activeLogs = logs;
            });
            expect(activeLogs.length).toBe(2);
        });
    });

    describe('setFilter', () => {
        beforeEach(() => {
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);
            service.addLogEntry(mockLogEntry3);
            service.setPlayerName('Player1');
        });

        it('should show all logs when filter is set to "all"', () => {
            service.setFilter('all');

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(TEST_LOG_COUNT);
        });

        it('should filter logs by player when filter is set to "player"', () => {
            service.setFilter('player');

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(2);
            expect(currentLogs).toContain(mockLogEntry1);
            expect(currentLogs).toContain(mockLogEntry3);
            expect(currentLogs).not.toContain(mockLogEntry2);
        });

        it('should not filter logs when player name is empty', () => {
            service.setPlayerName('');
            service.setFilter('player');

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });
            expect(currentLogs.length).toBe(TEST_LOG_COUNT);
            expect(currentLogs).toContain(mockLogEntry1);
            expect(currentLogs).toContain(mockLogEntry2);
            expect(currentLogs).toContain(mockLogEntry3);
        });
    });

    describe('addLogEntry', () => {
        it('should add log entry correctly', () => {
            service.addLogEntry(mockLogEntry1);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(1);
            expect(currentLogs[0]).toEqual(mockLogEntry1);
        });

        it('should add multiple log entries correctly', () => {
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(2);
            expect(currentLogs[0]).toEqual(mockLogEntry1);
            expect(currentLogs[1]).toEqual(mockLogEntry2);
        });

        it('should not add log entry with empty content', () => {
            const emptyLogEntry: GameLogEntry = {
                content: '',
                author: 'System',
                eventType: GameLogEventType.System,
                playersInvolved: [],
                timestamp: '12:00:00',
            };

            service.addLogEntry(emptyLogEntry);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(0);
        });

        it('should add timestamp if none is provided', () => {
            const logWithoutTimestamp: GameLogEntry = {
                content: 'Test without timestamp',
                author: 'System',
                eventType: GameLogEventType.System,
                playersInvolved: [],
            };

            jasmine.clock().install();
            const baseTime = new Date(TEST_YEAR, 1, 1, TEST_MONTH, TEST_DAY, 0);
            jasmine.clock().mockDate(baseTime);

            service.addLogEntry(logWithoutTimestamp);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs[0].timestamp).toBeDefined();
            expect(currentLogs[0].timestamp).toBe('10:30:00');

            jasmine.clock().uninstall();
        });
    });

    describe('clearLogs', () => {
        it('should clear all logs', () => {
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            let logsBeforeClear: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                logsBeforeClear = logs;
            });
            expect(logsBeforeClear.length).toBe(2);

            service.clearLogs();

            let logsAfterClear: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                logsAfterClear = logs;
            });
            expect(logsAfterClear.length).toBe(0);
        });
    });

    describe('resetLogs', () => {
        it('should reset all logs', () => {
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            let logsBeforeReset: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                logsBeforeReset = logs;
            });
            expect(logsBeforeReset.length).toBe(2);

            service.resetLogs();

            let logsAfterReset: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                logsAfterReset = logs;
            });
            expect(logsAfterReset.length).toBe(0);
        });
    });

    describe('Filter functionality', () => {
        beforeEach(() => {
            service.setPlayerName('Player1');
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);
            service.addLogEntry(mockLogEntry3);
        });

        it('should filter logs by player correctly', () => {
            service.setFilter('player');

            let filteredLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                filteredLogs = logs;
            });

            expect(filteredLogs.length).toBe(2);
            expect(filteredLogs[0]).toEqual(mockLogEntry1);
            expect(filteredLogs[1]).toEqual(mockLogEntry3);
        });

        it('should handle logs without playersInvolved array', () => {
            const logWithoutPlayers: GameLogEntry = {
                content: 'Log without players',
                author: 'System',
                eventType: GameLogEventType.System,
                timestamp: '12:10:00',
            };

            service.addLogEntry(logWithoutPlayers);
            service.setFilter('player');

            let filteredLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                filteredLogs = logs;
            });

            expect(filteredLogs.length).toBe(2);
            expect(filteredLogs).toContain(mockLogEntry1);
            expect(filteredLogs).toContain(mockLogEntry3);
            expect(filteredLogs).not.toContain(logWithoutPlayers);
        });

        it('should handle logs with empty playersInvolved array', () => {
            const logWithEmptyPlayers: GameLogEntry = {
                content: 'Log with empty players array',
                author: 'System',
                eventType: GameLogEventType.System,
                playersInvolved: [],
                timestamp: '12:10:00',
            };

            service.addLogEntry(logWithEmptyPlayers);
            service.setFilter('player');

            let filteredLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                filteredLogs = logs;
            });

            expect(filteredLogs.length).toBe(2);
            expect(filteredLogs).not.toContain(logWithEmptyPlayers);
        });
    });

    describe('Combined features', () => {
        it('should correctly combine player filtering and log tab active state', () => {
            service.setPlayerName('Player1');
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            service.setFilter('player');
            let filteredLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                filteredLogs = logs;
            });
            expect(filteredLogs.length).toBe(1);

            service.setLogTabActive(false);
            let inactiveLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                inactiveLogs = logs;
            });
            expect(inactiveLogs.length).toBe(0);

            service.setLogTabActive(true);
            let reactivatedLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                reactivatedLogs = logs;
            });
            expect(reactivatedLogs.length).toBe(1);
            expect(reactivatedLogs[0]).toEqual(mockLogEntry1);
        });

        it('should maintain filter state after clearing and adding new logs', () => {
            service.setPlayerName('Player1');
            service.setFilter('player');
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            service.clearLogs();

            service.addLogEntry(mockLogEntry3);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(1);
            expect(currentLogs[0]).toEqual(mockLogEntry3);
        });
    });
});
