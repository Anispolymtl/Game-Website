import { TIMER_REFRESH_MS } from '@app-server/constants/constants';
import { SocketEvent } from '@common/socket-events';
import { Server } from 'socket.io';

export class Timer {
    
    private _isComplete: boolean;
    private _isSecondary: boolean;
    private _isOnHold: boolean;
    private _isPaused: boolean;
    private _count: number;

    private _secondaryClients: string[];
    private updateClient: (count: number) => void;

    private _data: unknown;
    // Ne fonctionne pas avec type unknown
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private _interval: any;

    private _primaryCountHolder: number;
    private _primaryDataHolder: unknown;
    private primaryCallbackHolder: (data: unknown) => void;
    private callback: (data: unknown) => void;

    constructor(server: Server, roomId: string) {
        this.updateClient = (count: number) => {
            if (!this._isSecondary) {
                server.to(roomId).emit(SocketEvent.TimerUpdate, count);
            } else {
                this._secondaryClients.forEach((clientId: string) => server.to(clientId).emit(SocketEvent.TimerUpdate, count));
            }
        };
        this._isOnHold = false;
        this._isComplete = true;
        this._isSecondary = false;
        this._isPaused = false;
    }

    set(callback: (data?: unknown) => void, initialCount: number, data?: unknown): void {
        this.stop();

        this._isSecondary = false;
        this._isComplete = false;
        this._count = initialCount;
        this._data = data;
        this._isPaused = false;
        this.callback = callback;

        this.start();
    }

    savePrimary(): void {
        this._primaryCountHolder = this._count;
        this._primaryDataHolder = this._data;
        this.primaryCallbackHolder = this.callback;
    }

    setSecondary(callback: (data: unknown) => void, initialCount: number, clients: string[], data?: unknown): void {
        this.stop();

        this._secondaryClients = [...clients];

        this._isSecondary = true;
        this._isComplete = false;
        this._count = initialCount;
        this._data = data;
        this._isPaused = false;
        this.callback = callback;

        this.start();
    }

    start(): void {
        if (!this._isComplete) {
            this._interval = setInterval(() => this.decrement(), TIMER_REFRESH_MS);
        }
    }

    stop(): void {
        clearInterval(this._interval);
    }

    pause(): void {
        clearInterval(this._interval);
        this._isPaused = true;
        this.updateClient(this._count);
    }

    // Est-ce q'on arrete le timer quand le joueur choisir quel item rejeté?
    resume(): void {
        if (this._isPaused && !this._isComplete) {
            this._isPaused = false;
            this.start();
        }
    }

    end(data?: unknown): void {
        if (data !== undefined) {
            this._data = data;
        }
        this.stop();
        this._count = 0;
        this._isComplete = true;
        this._isPaused = false;
        this.doCallback();
    }

    hold(): void {
        this._isOnHold = true;
    }

    unhold(): boolean {
        this._isOnHold = false;
        const isCallback = this._count <= 0 && !this._isComplete;

        if (isCallback) {
            this.doCallback();
        }
        return isCallback;
    }

    shutDown(): void {
        this.stop();
        this._isComplete = true;
        this._isSecondary = false;
        this._isPaused = false;
        this._count = 0;
    }

    loadPrimary(): void {
        if (this._isSecondary) {
            this.stop();

            this._isComplete = false;
            this._isSecondary = false;
            this._isPaused = false;
            this._count = this._primaryCountHolder;
            this._data = this._primaryDataHolder;
            this.callback = this.primaryCallbackHolder;

            this.start();
        }
    }

    private decrement(): void {
        this.updateClient(this._count--);

        if (this._count >= 0) return;

        this.stop();
        this.doCallback();
    }

    private doCallback(): void {
        if (!this._isOnHold) {
            this._isComplete = true;
            this.callback(this._data);
        }
    }
}
