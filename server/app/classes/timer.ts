export class Timer {
    private isComplete: boolean;
    private count: number;
    private data;
    private interval;
    private callback: (data) => void;

    set(callback: (data) => void, initialCount: number, data) {
        this.isComplete = false;
        this.count = initialCount;
        this.data = data;
        this.callback = callback;

        this.start();
    }

    start() {
        if (!this.isComplete) this.interval = setInterval(() => this.decrement(), 1000);
    }

    pause() {
        clearInterval(this.interval);
    }

    private decrement() {
        this.count--;

        if (this.count === 0) {
            this.isComplete = true;
            this.pause();
            this.callback(this.data);
        }
    }
}
