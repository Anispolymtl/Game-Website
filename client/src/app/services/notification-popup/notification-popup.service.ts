import { Injectable } from '@angular/core';
import { CLOSE_POPUP_DELAY, CLOSE_POPUP_DELAY_TURN } from '@common/constants';
import { Log } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class NotificationPopupService {
    errorLog$: Observable<Log>;
    isLockError$: Observable<boolean>;
    private errorLogSubject = new BehaviorSubject<Log>({ title: '', errors: [] });
    private isLockErrorSubject = new BehaviorSubject<boolean>(false);

    constructor() {
        this.errorLog$ = this.errorLogSubject.asObservable();
        this.isLockError$ = this.isLockErrorSubject.asObservable();
    }

    showLockError(log?: Log): void {
        this.isLockErrorSubject.next(true);
        const defaultLog: Log = {
            title: 'La salle a été verrouillée',
            errors: ['De nouveaux joueurs ne pourront plus rejoindre la salle.'],
        };
        this.errorLogSubject.next(log || defaultLog);
    }

    showError(log: Log): void {
        this.errorLogSubject.next(log);
        setTimeout(() => {
            this.clearError();
        }, CLOSE_POPUP_DELAY);
    }

    showTurnNotification(message: string): void {
        const log: Log = { title: 'Notification', errors: [message] };
        this.errorLogSubject.next(log);
        setTimeout(() => {
            this.clearError();
        }, CLOSE_POPUP_DELAY_TURN);
    }

    clearError(): void {
        this.errorLogSubject.next({ title: '', errors: [] });
        this.isLockErrorSubject.next(false);
    }
}
