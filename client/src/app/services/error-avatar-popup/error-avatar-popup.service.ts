import { Injectable } from '@angular/core';
import { CLOSE_POPOP_DELAY } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ErrorAvatarPopupService {
    errorMessageSubject = new BehaviorSubject<string>('');
    errorMessage$: Observable<string> = this.errorMessageSubject.asObservable();

    showError(message: string): void {
        this.errorMessageSubject.next(message);
        setTimeout(() => {
            this.clearError();
        }, CLOSE_POPOP_DELAY);
    }

    clearError(): void {
        this.errorMessageSubject.next('');
    }
}
