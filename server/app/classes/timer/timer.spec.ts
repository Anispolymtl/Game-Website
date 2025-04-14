import { TIMER_REFRESH_MS } from '@app-server/constants/constants';
import { SocketEvent } from '@common/socket-events';
import { Timer } from './timer';
/* eslint-disable @typescript-eslint/no-magic-numbers */
class MockServer {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    events: Map<string, any[]> = new Map();

    to(id: string) {
        return {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            emit: (event: string, data: any) => {
                if (!this.events.has(id)) {
                    this.events.set(id, []);
                }
                this.events.get(id)?.push({ event, data });
            }
        };
    }

    clearEvents() {
        this.events.clear();
    }

    getEmittedEvents(id: string) {
        return this.events.get(id) || [];
    }
}

describe('Timer', () => {
    let timer: Timer;
    let mockServer: MockServer;
    const roomId = 'test-room';

    function advanceTimersByMs(ms: number) {
        jest.advanceTimersByTime(ms);
    }

    beforeEach(() => {
        jest.useFakeTimers();
        mockServer = new MockServer();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        timer = new Timer(mockServer as any, roomId);
    });

    afterEach(() => {
        jest.clearAllTimers();
        mockServer.clearEvents();
    });

    test('should initialize with default values', () => {
        expect(timer.isComplete).toBe(true);
        // @ts-ignore
        expect(timer.isSecondary).toBe(false);
        // @ts-ignore
        expect(timer.isOnHold).toBe(false);
    });

    test('should set timer correctly', () => {
        const callback = jest.fn();
        timer.set(callback, 5);

        expect(timer.isComplete).toBe(false);
        // @ts-ignore
        expect(timer.count).toBe(5);
        // @ts-ignore
        expect(timer.isSecondary).toBe(false);
    });

    test('should decrement count and emit updates', () => {
        const callback = jest.fn();
        timer.set(callback, 3);

        advanceTimersByMs(TIMER_REFRESH_MS);
        expect(mockServer.getEmittedEvents(roomId)).toHaveLength(1);
        expect(mockServer.getEmittedEvents(roomId)[0]).toEqual({
            event: SocketEvent.TimerUpdate,
            data: 3
        });

        advanceTimersByMs(TIMER_REFRESH_MS);
        expect(mockServer.getEmittedEvents(roomId)).toHaveLength(2);
        expect(mockServer.getEmittedEvents(roomId)[1]).toEqual({
            event: SocketEvent.TimerUpdate,
            data: 2
        });
    });

    test('should call callback when timer completes', () => {
        const callback = jest.fn();
        const testData = { test: 'data' };
        timer.set(callback, 2, testData);

        advanceTimersByMs(TIMER_REFRESH_MS * 3);

        expect(callback).toHaveBeenCalledWith(testData);
        expect(timer.isComplete).toBe(true);
    });

    test('should pause timer', () => {
        const callback = jest.fn();
        timer.set(callback, 5);

        advanceTimersByMs(TIMER_REFRESH_MS);
        timer.stop();
        advanceTimersByMs(TIMER_REFRESH_MS * 10);

        expect(callback).not.toHaveBeenCalled();
        // @ts-ignore
        expect(timer.count).toBe(4);
    });

    test('should end timer immediately', () => {
        const callback = jest.fn();
        const testData = { test: 'data' };
        timer.set(callback, 10, testData);

        const newData = { test: 'new-data' };
        timer.end(newData);

        expect(callback).toHaveBeenCalledWith(newData);
        expect(timer.isComplete).toBe(true);
        // @ts-ignore
        expect(timer.count).toBe(0);
    });

    test('should hold timer and prevent callback', () => {
        const callback = jest.fn();
        timer.set(callback, 2);

        timer.hold();
        advanceTimersByMs(TIMER_REFRESH_MS * 3);

        expect(callback).not.toHaveBeenCalled();
        expect(timer.isComplete).toBe(false);
    });

    test('should unhold timer and trigger callback if count <= 0', () => {
        const callback = jest.fn();
        timer.set(callback, 2);

        timer.hold();
        advanceTimersByMs(TIMER_REFRESH_MS * 3);

        const result = timer.unhold();

        expect(result).toBe(true);
        expect(callback).toHaveBeenCalled();
        expect(timer.isComplete).toBe(true);
    });

    test('should unhold timer without triggering callback if count > 0', () => {
        const callback = jest.fn();
        timer.set(callback, 5);

        timer.hold();
        advanceTimersByMs(TIMER_REFRESH_MS);

        const result = timer.unhold();

        expect(result).toBe(false);
        expect(callback).not.toHaveBeenCalled();
    });

    test('should set secondary timer correctly', () => {
        const callback = jest.fn();
        const clients = ['client1', 'client2'];
        timer.setSecondary(callback, 3, clients);

        expect(timer.isComplete).toBe(false);
        // @ts-ignore
        expect(timer.isSecondary).toBe(true);
        // @ts-ignore
        expect(timer.secondaryClients).toEqual(clients);

        advanceTimersByMs(TIMER_REFRESH_MS);

        expect(mockServer.getEmittedEvents('client1')).toHaveLength(1);
        expect(mockServer.getEmittedEvents('client2')).toHaveLength(1);
        expect(mockServer.getEmittedEvents(roomId)).toHaveLength(0);
    });

    test('should save and load primary timer state', () => {
        const primaryCallback = jest.fn();
        const primaryData = { test: 'primary' };
        timer.set(primaryCallback, 5, primaryData);

        timer.savePrimary();

        const secondaryCallback = jest.fn();
        const clients = ['client1'];
        timer.setSecondary(secondaryCallback, 2, clients);

        // @ts-ignore
        expect(timer.isSecondary).toBe(true);

        timer.loadPrimary();

        // @ts-ignore
        expect(timer.isSecondary).toBe(false);
        // @ts-ignore
        expect(timer.count).toBe(5);
        // @ts-ignore
        expect(timer.data).toBe(primaryData);

        advanceTimersByMs(TIMER_REFRESH_MS * 6);

        expect(primaryCallback).toHaveBeenCalledWith(primaryData);
        expect(secondaryCallback).not.toHaveBeenCalled();
    });

    test('should shut down timer completely', () => {
        const callback = jest.fn();
        timer.set(callback, 5);

        timer.shutDown();

        expect(timer.isComplete).toBe(true);
        // @ts-ignore
        expect(timer.isSecondary).toBe(false);
        // @ts-ignore
        expect(timer.count).toBe(0);

        advanceTimersByMs(TIMER_REFRESH_MS * 10);
        expect(callback).not.toHaveBeenCalled();
    });

    test('should pause timer correctly', () => {
        const callback = jest.fn();
        timer.set(callback, 5);

        // Premier événement émis lors du set
        advanceTimersByMs(TIMER_REFRESH_MS);
        timer.pause();

        // @ts-ignore - accessing private property for testing
        expect(timer.isPaused).toBe(true);
        const events = mockServer.getEmittedEvents(roomId);
        expect(events[1]).toEqual({
            event: SocketEvent.TimerUpdate,
            data: 4  // Le compte est décrémenté après le premier TIMER_REFRESH_MS
        });
    });

    test('should not resume timer if not paused', () => {
        const callback = jest.fn();
        timer.set(callback, 5);

        // Premier événement émis lors du set
        advanceTimersByMs(TIMER_REFRESH_MS);
        timer.resume();

        // @ts-ignore - accessing private property for testing
        expect(timer.isPaused).toBe(false);
        const events = mockServer.getEmittedEvents(roomId);
        expect(events).toHaveLength(1);
        expect(events[0]).toEqual({
            event: SocketEvent.TimerUpdate,
            data: 5
        });
    });

    test('should not resume timer if complete', () => {
        const callback = jest.fn();
        timer.set(callback, 5);
        timer.pause();
        timer.end();

        timer.resume();

        // @ts-ignore - accessing private property for testing
        expect(timer.isPaused).toBe(false);
        expect(callback).toHaveBeenCalled();
    });

    test('should resume timer correctly when paused', () => {
        const callback = jest.fn();
        timer.set(callback, 5);  // Premier événement (5)

        advanceTimersByMs(TIMER_REFRESH_MS);  // Deuxième événement (4)
        timer.pause();  // Troisième événement (4)

        timer.resume();
        advanceTimersByMs(TIMER_REFRESH_MS);  // Quatrième événement (3)

        // @ts-ignore - accessing private property for testing
        expect(timer.isPaused).toBe(false);
        const events = mockServer.getEmittedEvents(roomId);
        expect(events).toHaveLength(3);
        expect(events.map((e) => e.data)).toEqual([5, 4, 4]);
    });
});
