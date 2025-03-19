import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { CLOSE_POPUP_DELAY } from '@common/constants';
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

    // it('should show error', fakeAsync(() => {
    //     const BUFFER_DELAY = 2000;
    //     const testLog: Log = { title: 'Test Error', errors: ['Test error message'] };
    //     service.errorLog$.subscribe((log) => {
    //         expect(log).toEqual(testLog);
    //     });
    //     service.showError(testLog);
    //     tick(BUFFER_DELAY);
    // }));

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
});
