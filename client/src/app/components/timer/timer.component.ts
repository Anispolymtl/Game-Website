import { Component, inject, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { SocketEvent } from '@common/socket-events';

@Component({
    selector: 'app-timer',
    imports: [],
    templateUrl: './timer.component.html',
    styleUrl: './timer.component.scss',
})
export class TimerComponent implements OnDestroy {
    minutes: number;
    seconds: number;

    private readonly socketService: SocketClientService;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.minutes = 0;
        this.seconds = 0;

        this.socketService.on(SocketEvent.TimerUpdate, this.refreshTimer);
    }

    ngOnDestroy(): void {
        this.socketService.off(SocketEvent.TimerUpdate, this.refreshTimer);
    }

    private refreshTimer = (seconds: number) => (this.seconds = seconds);
}
