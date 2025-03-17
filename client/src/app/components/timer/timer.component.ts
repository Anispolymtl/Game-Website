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
    minutes: number = 0;
    seconds: number = 0;

    private readonly socketService: SocketClientService;

    constructor() {
        this.socketService = inject(SocketClientService);

        this.socketService.on(SocketEvent.timerUpdate, this.refreshTimer);
    }

    ngOnDestroy(): void {
        this.socketService.off(SocketEvent.timerUpdate, this.refreshTimer);
    }

    private refreshTimer = (seconds: number) => { console.log(seconds); (this.seconds = seconds) };
}
