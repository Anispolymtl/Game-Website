import { TestBed } from '@angular/core/testing';
import { GameLogEventType } from '@common/constants';
import { GameLogEntry } from '@common/interfaces';
import { GameLogService } from './gamelog.service';

describe('GameLogService', () => {
    // Constants to avoid magic numbers
    const TEST_LOG_COUNT = 3;
    const TEST_YEAR = 2023;
    const TEST_MONTH = 10;
    const TEST_DAY = 30;

    let service: GameLogService;

    // Sample log entries for testing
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

        // Reset service state before each test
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
            // Add logs first
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            // Change filter to player
            service.setFilter('player');

            // Set player name and verify logs are filtered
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

            // Add some logs
            service.addLogEntry(mockLogEntry1);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(1);
        });

        it('should update log tab active state to false and clear visible logs', () => {
            // Add some logs
            service.addLogEntry(mockLogEntry1);

            // Set tab inactive
            service.setLogTabActive(false);

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            expect(currentLogs.length).toBe(0);
        });

        it('should restore logs when tab becomes active again', () => {
            // Add logs
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            // Set tab inactive
            service.setLogTabActive(false);

            let inactiveLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                inactiveLogs = logs;
            });
            expect(inactiveLogs.length).toBe(0);

            // Set tab active again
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
            // Add test logs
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

            expect(currentLogs.length).toBe(TEST_LOG_COUNT); // Changed from 0 to 3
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

            // Mock date for consistent testing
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
            // Add some logs
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            // Verify logs are added
            let logsBeforeClear: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                logsBeforeClear = logs;
            });
            expect(logsBeforeClear.length).toBe(2);

            // Clear logs
            service.clearLogs();

            // Verify logs are cleared
            let logsAfterClear: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                logsAfterClear = logs;
            });
            expect(logsAfterClear.length).toBe(0);
        });
    });

    describe('resetLogs', () => {
        it('should reset all logs', () => {
            // Add some logs
            service.addLogEntry(mockLogEntry1);
            service.addLogEntry(mockLogEntry2);

            // Verify logs are added
            let logsBeforeReset: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                logsBeforeReset = logs;
            });
            expect(logsBeforeReset.length).toBe(2);

            // Reset logs
            service.resetLogs();

            // Verify logs are reset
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
            service.addLogEntry(mockLogEntry1); // Player1
            service.addLogEntry(mockLogEntry2); // Player2
            service.addLogEntry(mockLogEntry3); // Player1 and Player2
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

            // Should only include logs with Player1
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

            // Should only include logs with Player1
            expect(filteredLogs.length).toBe(2);
            expect(filteredLogs).not.toContain(logWithEmptyPlayers);
        });
    });

    describe('Combined features', () => {
        it('should correctly combine player filtering and log tab active state', () => {
            service.setPlayerName('Player1');
            service.addLogEntry(mockLogEntry1); // Player1
            service.addLogEntry(mockLogEntry2); // Player2

            // Set player filter and check
            service.setFilter('player');
            let filteredLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                filteredLogs = logs;
            });
            expect(filteredLogs.length).toBe(1);

            // Set tab inactive and check
            service.setLogTabActive(false);
            let inactiveLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                inactiveLogs = logs;
            });
            expect(inactiveLogs.length).toBe(0);

            // Reactivate tab and check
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
            service.addLogEntry(mockLogEntry1); // Player1
            service.addLogEntry(mockLogEntry2); // Player2

            // Clear logs
            service.clearLogs();

            // Add new logs
            service.addLogEntry(mockLogEntry3); // Player1 and Player2

            let currentLogs: GameLogEntry[] = [];
            service.logs.subscribe((logs) => {
                currentLogs = logs;
            });

            // Should still be filtering by Player1
            expect(currentLogs.length).toBe(1);
            expect(currentLogs[0]).toEqual(mockLogEntry3);
        });
    });
});
