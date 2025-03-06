import { Component, OnDestroy, OnInit } from '@angular/core';
import { TIMER_30_SECONDS, SECONDS_PER_MINUTE, POLLRATE_INTERVAL_1_SECOND } from '@common/constants';
import { interval, Subscription } from 'rxjs';

@Component({
    selector: 'app-timer',
    imports: [],
    templateUrl: './timer.component.html',
    styleUrl: './timer.component.scss',
})
export class TimerComponent implements OnInit, OnDestroy {
    minutes: number = 0;
    seconds: number = 0;

    private timerSubscription: Subscription = new Subscription();
    private totalSeconds = TIMER_30_SECONDS;

    ngOnInit() {
        this.startTimer();
    }

    ngOnDestroy() {
        if (this.timerSubscription) {
            this.timerSubscription.unsubscribe();
        }
    }

    startTimer() {
        this.minutes = Math.floor(this.totalSeconds / SECONDS_PER_MINUTE);
        this.seconds = this.totalSeconds % SECONDS_PER_MINUTE;

        this.timerSubscription = interval(POLLRATE_INTERVAL_1_SECOND).subscribe(() => {
            if (this.totalSeconds > 0) {
                this.totalSeconds--;
                this.minutes = Math.floor(this.totalSeconds / SECONDS_PER_MINUTE);
                this.seconds = this.totalSeconds % SECONDS_PER_MINUTE;
            } else {
                this.timerSubscription.unsubscribe();
            }
        });
    }

    setTimer(seconds: number) {
        this.totalSeconds = seconds;
        this.startTimer();
    }
}
