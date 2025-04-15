import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { CLOSE_POPUP_DELAY, CLOSE_POPUP_DELAY_TURN } from '@common/constants';
import { Log } from '@common/interfaces';
import { NotificationPopupService } from './notification-popup.service';

describe('NotificationPopupService', () => {
    let service: NotificationPopupService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [NotificationPopupService],
        });

        service = TestBed.inject(NotificationPopupService);

        jasmine.clock().install();
    });

    afterEach(() => {
        jasmine.clock().uninstall();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize with empty error log', (done) => {
        service.errorLog$.subscribe((log: Log) => {
            expect(log).toEqual({ title: '', errors: [] });
            done();
        });
    });

    it('should initialize with isLockError as false', (done) => {
        service.isLockError$.subscribe((isLocked: boolean) => {
            expect(isLocked).toBeFalse();
            done();
        });
    });

    describe('showLockError', () => {
        it('should set isLockError to true and update error log', () => {
            const mockLog: Log = { title: 'Lock Error', errors: ['This is a lock error'] };
            const isLockErrorSpy = jasmine.createSpy('isLockError subscription');
            const errorLogSpy = jasmine.createSpy('errorLog subscription');

            service.isLockError$.subscribe(isLockErrorSpy);
            service.errorLog$.subscribe(errorLogSpy);

            service.showLockError(mockLog);

            expect(isLockErrorSpy).toHaveBeenCalledWith(true);
            expect(errorLogSpy).toHaveBeenCalledWith(mockLog);
        });
    });

    describe('showError', () => {
        it('should update error log and clear after delay', fakeAsync(() => {
            const mockLog: Log = { title: 'Test Error', errors: ['This is a test error'] };
            const errorLogSpy = jasmine.createSpy('errorLog subscription');

            service.errorLog$.subscribe(errorLogSpy);

            service.showError(mockLog);

            expect(errorLogSpy).toHaveBeenCalledWith(mockLog);

            tick(CLOSE_POPUP_DELAY);

            expect(errorLogSpy).toHaveBeenCalledWith({ title: '', errors: [] });
        }));

        it('should call clearError after delay', fakeAsync(() => {
            const mockLog: Log = { title: 'Test Error', errors: ['This is a test error'] };
            spyOn(service, 'clearError');

            service.showError(mockLog);

            tick(CLOSE_POPUP_DELAY);

            expect(service.clearError).toHaveBeenCalled();
        }));
    });

    describe('showTurnNotification', () => {
        it('should set notification log and clear after turn delay', fakeAsync(() => {
            const testMessage = 'Turn notification message';
            const expectedLog: Log = { title: 'Notification', errors: [testMessage] };
            const errorLogSpy = jasmine.createSpy('errorLog subscription');

            service.errorLog$.subscribe(errorLogSpy);

            service.showTurnNotification(testMessage);

            expect(errorLogSpy).toHaveBeenCalledWith(expectedLog);

            tick(CLOSE_POPUP_DELAY_TURN);

            expect(errorLogSpy).toHaveBeenCalledWith({ title: '', errors: [] });
        }));

        it('should call clearError after turn delay', fakeAsync(() => {
            spyOn(service, 'clearError');

            service.showTurnNotification('Test turn message');

            tick(CLOSE_POPUP_DELAY_TURN);

            expect(service.clearError).toHaveBeenCalled();
        }));
    });

    describe('showEndGame', () => {
        it('should update error log with end game message', () => {
            const mockEndGameLog: Log = {
                title: 'Game Over',
                errors: ['Player 1 has won the game!'],
            };
            const errorLogSpy = jasmine.createSpy('errorLog subscription');

            service.errorLog$.subscribe(errorLogSpy);
            errorLogSpy.calls.reset();

            service.showEndGame(mockEndGameLog);

            expect(errorLogSpy).toHaveBeenCalledWith(mockEndGameLog);
        });

        it('should not automatically clear the end game message', fakeAsync(() => {
            const mockEndGameLog: Log = {
                title: 'Game Over',
                errors: ['Player 1 has won the game!'],
            };
            spyOn(service, 'clearError');

            service.showEndGame(mockEndGameLog);

            tick(CLOSE_POPUP_DELAY);
            tick(CLOSE_POPUP_DELAY_TURN);

            expect(service.clearError).not.toHaveBeenCalled();
        }));
    });

    describe('clearError', () => {
        it('should reset error log and isLockError', () => {
            const mockLog: Log = { title: 'Test Error', errors: ['Error message'] };
            service.showLockError(mockLog);

            const isLockErrorSpy = jasmine.createSpy('isLockError subscription');
            const errorLogSpy = jasmine.createSpy('errorLog subscription');

            service.isLockError$.subscribe(isLockErrorSpy);
            service.errorLog$.subscribe(errorLogSpy);

            isLockErrorSpy.calls.reset();
            errorLogSpy.calls.reset();

            service.clearError();

            expect(isLockErrorSpy).toHaveBeenCalledWith(false);
            expect(errorLogSpy).toHaveBeenCalledWith({ title: '', errors: [] });
        });
    });
});
