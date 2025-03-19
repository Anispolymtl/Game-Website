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
            event: SocketEvent.timerUpdate,
            data: 3
        });

        advanceTimersByMs(TIMER_REFRESH_MS);
        expect(mockServer.getEmittedEvents(roomId)).toHaveLength(2);
        expect(mockServer.getEmittedEvents(roomId)[1]).toEqual({
            event: SocketEvent.timerUpdate,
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
        timer.pause();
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
});