import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { CLOSE_POPUP_DELAY } from '@common/constants';
import { ErrorPopupService } from './error-popup.service';
import { Log } from '@common/interfaces';

describe('ErrorPopupService', () => {
    let service: ErrorPopupService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(ErrorPopupService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should show error', () => {
        const testLog: Log = { title: 'Test Error', errors: ['Test error message'] };
        service.showError(testLog);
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
