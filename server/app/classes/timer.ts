import { SocketEvent } from "@common/socket-events";
import { Server } from "socket.io";

export class Timer {
    private isComplete: boolean;
    private isSecondary: boolean;
    private count: number;

    private updateClient: (count: number) => void;

    private data;
    private interval;
    private callback: (data) => void;

    private primaryCountHolder: number;
    private primaryDataHolder;
    private primaryCallbackHolder: (data) => void;

    constructor(server: Server, roomId) {
        this.updateClient = (count: number) => server.to(roomId).emit(SocketEvent.timerUpdate, count);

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

    setSecondary(callback: (data) => void, initialCount: number, data): void {
        this.pause();

        if (this.isComplete) {
            this.set(callback, initialCount, data);
            return;
        }

        this.isSecondary = true;
        this.loadSecondary(callback, initialCount, data);

        this.start();
    }

    start(): void {
        if (!this.isComplete) this.interval = setInterval(() => this.decrement(), 1000);
    }

    pause(): void {
        clearInterval(this.interval);
    }

    private loadPrimary() {
        this.isSecondary = false;
        this.count = this.primaryCountHolder;
        this.data = this.primaryDataHolder;
        this.callback = this.primaryCallbackHolder;
    }

    private loadSecondary(callback: (data) => void, initialCount: number, data): void {
        this.primaryCountHolder = this.count;
        this.count = initialCount;

        this.primaryDataHolder = this.data;
        this.data = data;

        this.primaryCallbackHolder = this.callback;
        this.callback = callback;
    }

    private decrement(): void {
        this.updateClient(--this.count);

        if (this.count > 0) return;

        this.pause();

        // CHECK THIS LOGIC AGAIN
        if (this.isSecondary) {
            this.callback(this.data);
            this.loadPrimary();
            this.start();
            return;
        }

        this.isComplete = true;
        this.callback(this.data);
    }
}
