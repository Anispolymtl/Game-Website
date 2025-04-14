import { TIMER_REFRESH_MS } from '@app-server/constants/constants';
import { SocketEvent } from '@common/socket-events';
import { Server } from 'socket.io';

export class Timer {
    isComplete: boolean;
    private isSecondary: boolean;
    private isOnHold: boolean;
    private count: number;
    private isPaused: boolean;

    private secondaryClients: string[];
    private updateClient: (count: number) => void;

    private data: unknown;
    // Ne fonctionne pas avec type unknown
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private interval: any;
    private callback: (data: unknown) => void;

    private primaryCountHolder: number;
    private primaryDataHolder: unknown;
    private primaryCallbackHolder: (data: unknown) => void;

    constructor(server: Server, roomId: string) {
        this.updateClient = (count: number) => {
            if (!this.isSecondary) {
                server.to(roomId).emit(SocketEvent.TimerUpdate, count);
            } else {
                this.secondaryClients.forEach((clientId: string) => server.to(clientId).emit(SocketEvent.TimerUpdate, count));
            }
        };
        this.isOnHold = false;
        this.isComplete = true;
        this.isSecondary = false;
        this.isPaused = false;
    }

    set(callback: (data?: unknown) => void, initialCount: number, data?: unknown): void {
        this.stop();

        this.isSecondary = false;
        this.isComplete = false;
        this.count = initialCount;
        this.data = data;
        this.isPaused = false;
        this.callback = callback;

        this.start();
    }

    savePrimary() {
        this.primaryCountHolder = this.count;
        this.primaryDataHolder = this.data;
        this.primaryCallbackHolder = this.callback;
    }

    setSecondary(callback: (data: unknown) => void, initialCount: number, clients: string[], data?: unknown): void {
        this.stop();

        this.secondaryClients = [...clients];

        this.isSecondary = true;
        this.isComplete = false;
        this.count = initialCount;
        this.data = data;
        this.isPaused = false;
        this.callback = callback;

        this.start();
    }

    start(): void {
        if (!this.isComplete) {
            this.interval = setInterval(() => this.decrement(), TIMER_REFRESH_MS);
        }
    }

    stop(): void {
        clearInterval(this.interval);
    }

    pause(): void {
        clearInterval(this.interval);
        this.isPaused = true;
        this.updateClient(this.count);
    }

    // Est-ce q'on arrete le timer quand le joueur choisir quel item rejeté?
    resume(): void {
        if (this.isPaused && !this.isComplete) {
            this.isPaused = false;
            this.start();
        }
    }

    end(data?: unknown): void {
        if (data !== undefined) {
            this.data = data;
        }
        this.stop();
        this.count = 0;
        this.isComplete = true;
        this.isPaused = false;
        this.doCallback();
    }

    hold(): void {
        this.isOnHold = true;
    }

    unhold(): boolean {
        this.isOnHold = false;
        const isCallback = this.count <= 0 && !this.isComplete;

        if (isCallback) {
            this.doCallback();
        }
        return isCallback;
    }

    shutDown(): void {
        this.stop();
        this.isComplete = true;
        this.isSecondary = false;
        this.isPaused = false;
        this.count = 0;
    }

    loadPrimary(): void {
        if (this.isSecondary) {
            this.stop();

            this.isComplete = false;
            this.isSecondary = false;
            this.isPaused = false;
            this.count = this.primaryCountHolder;
            this.data = this.primaryDataHolder;
            this.callback = this.primaryCallbackHolder;

            this.start();
        }
    }

    private decrement(): void {
        this.updateClient(this.count--);

        if (this.count >= 0) return;

        this.stop();
        this.doCallback();
    }

    private doCallback(): void {
        if (!this.isOnHold) {
            this.isComplete = true;
            this.callback(this.data);
        }
    }
}
