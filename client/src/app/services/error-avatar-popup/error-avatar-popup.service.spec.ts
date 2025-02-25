import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { CLOSE_POPOP_DELAY } from '@common/constants';
import { ErrorAvatarPopupService } from './error-avatar-popup.service';

describe('ErrorPopupService', () => {
    let service: ErrorAvatarPopupService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(ErrorAvatarPopupService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should show an error message', () => {
        const testMessage = 'Test error message';
        service.showError(testMessage);
        service.errorMessage$.subscribe((message) => {
            expect(message).toBe(testMessage);
        });
    });

    it('should clear the error message', () => {
        service.showError('Test error message');
        service.clearError();
        service.errorMessage$.subscribe((message) => {
            expect(message).toBe('');
        });
    });

    it('should automatically clear the error message after the delay', fakeAsync(() => {
        const testMessage = 'Test error message';
        service.showError(testMessage);
        tick(CLOSE_POPOP_DELAY);
        service.errorMessage$.subscribe((message) => {
            expect(message).toBe('');
        });
    }));
});
