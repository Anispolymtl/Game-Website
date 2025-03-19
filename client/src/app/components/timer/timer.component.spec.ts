import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { SocketEvent } from '@common/socket-events';
import { TimerComponent } from './timer.component';

describe('TimerComponent', () => {
    let component: TimerComponent;
    let fixture: ComponentFixture<TimerComponent>;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;

    beforeEach(async () => {
        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['on', 'off']);

        await TestBed.configureTestingModule({
            imports: [TimerComponent], // ✅ Import standalone component
            providers: [{ provide: SocketClientService, useValue: socketServiceSpy }],
        }).compileComponents();

        fixture = TestBed.createComponent(TimerComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should subscribe to timerUpdate event on init', () => {
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.timerUpdate, jasmine.any(Function));
    });

    it('should unsubscribe from timerUpdate event on destroy', () => {
        component.ngOnDestroy();
        expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.timerUpdate, jasmine.any(Function));
    });

    it('should update seconds when refreshTimer is called', () => {
        const TIMER_DELAY = 30;
        const timerCallback = socketServiceSpy.on.calls.mostRecent().args[1];
        timerCallback(TIMER_DELAY);

        expect(component.seconds).toBe(TIMER_DELAY);
    });
});
