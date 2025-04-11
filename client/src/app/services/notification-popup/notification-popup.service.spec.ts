import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { CLOSE_POPUP_DELAY, CLOSE_POPUP_DELAY_TURN } from '@common/constants';
import { Log } from '@common/interfaces';
import { NotificationPopupService } from './notification-popup.service';

describe('NotificationPopupService', () => {
    let service: NotificationPopupService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(NotificationPopupService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should show lock error', () => {
        const testLog: Log = { title: 'Test Error', errors: ['Test error message'] };
        service.showLockError(testLog);
        service.isLockError$.subscribe((isLocked) => {
            expect(isLocked).toBeTrue();
        });
        service.errorLog$.subscribe((log) => {
            expect(log).toEqual(testLog);
        });
    });

    it('should clear error', () => {
        const testLog: Log = { title: 'Test Error', errors: ['Test error message'] };
        service.showError(testLog);
        service.clearError();
        service.errorLog$.subscribe((log) => {
            expect(log).toEqual({ title: '', errors: [] });
        });
    });

    it('should automatically clear the error message after the delay', fakeAsync(() => {
        const testLog: Log = { title: 'Test Error', errors: ['Test error message'] };
        service.showError(testLog);
        tick(CLOSE_POPUP_DELAY);
        service.errorLog$.subscribe((log) => {
            expect(log).toEqual({ title: '', errors: [] });
        });
    }));

    it('should show a turn notification and clear it after delay', fakeAsync(() => {
        const message = "C'est ton tour !";
        const expectedLog: Log = {
            title: 'Notification',
            errors: [message],
        };

        let currentLog: Log | undefined;
        service.errorLog$.subscribe((log) => {
            currentLog = log;
        });

        service.showTurnNotification(message);
        expect(currentLog).toEqual(expectedLog);

        tick(CLOSE_POPUP_DELAY_TURN);
        expect(currentLog).toEqual({ title: '', errors: [] });
    }));
});
