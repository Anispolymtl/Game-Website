import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { TimerComponent } from './timer.component';
import { POLLRATE_INTERVAL_1_SECOND, SECONDS_PER_MINUTE, TIMER_30_SECONDS } from '@common/constants';

describe('TimerComponent', () => {
    let component: TimerComponent;
    let fixture: ComponentFixture<TimerComponent>;

    const NUMBER_THREE = 3;
    const NUMBER_FOOR = 4;
    const NUMBER_SIX = 6;
    const NUMBER_TEN = 10;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TimerComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(TimerComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize timer correctly on start', () => {
        const initialTime = TIMER_30_SECONDS * NUMBER_THREE;
        component.setTimer(initialTime);
        expect(component.minutes).toBe(Math.floor(initialTime / SECONDS_PER_MINUTE));
        expect(component.seconds).toBe(initialTime % SECONDS_PER_MINUTE);
    });

    it('should decrease seconds correctly over time', fakeAsync(() => {
        const initialTime = TIMER_30_SECONDS / NUMBER_THREE;
        component.setTimer(initialTime);
        tick(POLLRATE_INTERVAL_1_SECOND * (TIMER_30_SECONDS / NUMBER_SIX));
        expect(component.minutes).toBe(Math.floor((initialTime - TIMER_30_SECONDS / NUMBER_SIX) / SECONDS_PER_MINUTE));
        expect(component.seconds).toBe((initialTime - TIMER_30_SECONDS / NUMBER_SIX) % SECONDS_PER_MINUTE);
    }));

    it('should stop at 0 seconds', fakeAsync(() => {
        const initialTime = TIMER_30_SECONDS / NUMBER_TEN;
        component.setTimer(initialTime);
        tick(POLLRATE_INTERVAL_1_SECOND * (TIMER_30_SECONDS / NUMBER_SIX));
        expect(component.minutes).toBe(0);
        expect(component.seconds).toBe(0);
    }));

    it('should unsubscribe from timer on component destroy', () => {
        spyOn(component['timerSubscription'], 'unsubscribe');
        component.ngOnDestroy();
        expect(component['timerSubscription'].unsubscribe).toHaveBeenCalled();
    });

    it('should restart timer when setTimer is called', fakeAsync(() => {
        const initialTime = TIMER_30_SECONDS * 2;
        const newTime = TIMER_30_SECONDS * NUMBER_FOOR;
        component.setTimer(initialTime);
        tick(POLLRATE_INTERVAL_1_SECOND * (TIMER_30_SECONDS / 2));
        component.setTimer(newTime);
        expect(component.minutes).toBe(Math.floor(newTime / SECONDS_PER_MINUTE));
        expect(component.seconds).toBe(newTime % SECONDS_PER_MINUTE);
    }));
});
