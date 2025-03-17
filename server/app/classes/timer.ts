import { TIMER_REFRESH_MS } from '@app-server/constants/constants';
import { SocketEvent } from '@common/socket-events';
import { Server } from 'socket.io';

export class Timer {
    isComplete: boolean;
    private isSecondary: boolean;
    private isOnHold: boolean;
    private count: number;

    private secondaryClients: string[];
    private updateClient: (count: number) => void;

    private data;
    private interval;
    private callback: (data) => void;

    private primaryCountHolder: number;
    private primaryDataHolder;
    private primaryCallbackHolder: (data) => void;

    constructor(server: Server, roomId) {
        this.updateClient = (count: number) => {
            if (!this.isSecondary) server.to(roomId).emit(SocketEvent.timerUpdate, count);
            else this.secondaryClients.forEach((clientId: string) => server.to(clientId).emit(SocketEvent.timerUpdate, count));
        }
        this.isOnHold = false;
        this.isComplete = true;
        this.isSecondary = false;
    }

    set(callback: (data?) => void, initialCount: number, data?): void {
        this.pause();

        this.isSecondary = false;
        this.isComplete = false;
        this.count = initialCount;
        this.data = data;
        this.callback = callback;

        this.start();
    }

    setSecondary(callback: (data) => void, initialCount: number, clients: string[], data?): void {
        this.pause();

        this.secondaryClients = [...clients];

        if (this.isComplete) {
            this.set(callback, initialCount, data);
            return;
        }

        this.loadSecondary(callback, initialCount, data);
        this.start();
    }

    start(): void {
        if (!this.isComplete) this.interval = setInterval(() => this.decrement(), TIMER_REFRESH_MS);
    }

    pause(): void {
        clearInterval(this.interval);
    }

    end(data?): void {
        if (data !== undefined) this.data = data;
        this.pause();
        this.count = 0;
        this.isComplete = true;
        this.doCallback();
    }

    hold(): void {
        this.isOnHold = true;
    }

    unhold(): boolean {
        this.isOnHold = false;
        const isCallback = this.count <= 0 && !this.isComplete;

        if (isCallback) this.doCallback();
        return isCallback;
    }

    shutDown(): void {
        this.pause();
        this.isComplete = true;
        this.isSecondary = false;
        this.count = 0;
    }

    loadPrimary(): void {
        if (this.isSecondary) {
            this.pause();

            this.isSecondary = false;
            this.count = this.primaryCountHolder;
            this.data = this.primaryDataHolder;
            this.callback = this.primaryCallbackHolder;

            this.start();
        }
    }

    private loadSecondary(callback: (data) => void, initialCount: number, data): void {
        this.isSecondary = true;

        this.primaryCountHolder = this.count;
        this.count = initialCount;

        this.primaryDataHolder = this.data;
        this.data = data;

        this.primaryCallbackHolder = this.callback;
        this.callback = callback;
    }

    private decrement(): void {
        this.updateClient(this.count--);

        if (this.count >= 0) return;

        this.pause();
        this.doCallback();
    }

    private doCallback() {
        if (!this.isOnHold) {
            this.isComplete = true;
            this.callback(this.data);
        }
    }
}
