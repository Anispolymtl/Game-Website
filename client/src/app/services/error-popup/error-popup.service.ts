import { Injectable } from '@angular/core';
import { CLOSE_POPUP_DELAY } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';
import { Log } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class ErrorPopupService {
    errorLogSubject = new BehaviorSubject<Log>({ title: '', errors: [] });
    errorLog$: Observable<Log> = this.errorLogSubject.asObservable();

    showError(log: Log): void {
        this.errorLogSubject.next(log);
        setTimeout(() => {
            this.clearError();
        }, CLOSE_POPUP_DELAY);
    }

    clearError(): void {
        this.errorLogSubject.next({ title: '', errors: [] });
    }
}
