import { Component } from '@angular/core';
import { TimerComponent } from '@app/components/timer/timer.component';

@Component({
    selector: 'app-player-timer',
    imports: [TimerComponent],
    templateUrl: './player-timer.component.html',
    styleUrl: './player-timer.component.scss',
})
export class PlayerTimerComponent {}
