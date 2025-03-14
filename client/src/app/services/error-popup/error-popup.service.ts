import { Injectable } from '@angular/core';
import { CLOSE_POPUP_DELAY } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';
import { Log } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class ErrorPopupService {
    errorLog$: Observable<Log>; 
    isLockError$: Observable<boolean>;
    private errorLogSubject = new BehaviorSubject<Log>({ title: '', errors: [] });
    private isLockErrorSubject = new BehaviorSubject<boolean>(false);

    constructor() {
        this.errorLog$ = this.errorLogSubject.asObservable();
        this.isLockError$ = this.isLockErrorSubject.asObservable();
    }

    
    showLockError(log: Log): void {
        this.isLockErrorSubject.next(true);
        this.errorLogSubject.next(log);
    }

    showError(log: Log): void {
        this.errorLogSubject.next(log);
        setTimeout(() => {
            this.clearError();
        }, CLOSE_POPUP_DELAY);
    }

    clearError(): void {
        this.errorLogSubject.next({ title: '', errors: [] });
        this.isLockErrorSubject.next(false);
    }
}
