import { Component } from '@angular/core';
import { ErrorAvatarPopupService } from '@app/services/error-avatar-popup/error-avatar-popup.service';
import { Observable } from 'rxjs';

@Component({
    selector: 'app-error-avatar-popup',
    imports: [],
    templateUrl: './error-avatar-popup.component.html',
    styleUrl: './error-avatar-popup.component.scss',
})
export class ErrorAvatarPopupComponent {
    errorMessage$: Observable<string>;
    isVisible = false;
    errorMessages: string[] = [];

    constructor(private errorPopupService: ErrorAvatarPopupService) {
        this.errorMessage$ = this.errorPopupService.errorMessage$;
        this.errorMessage$.subscribe((message) => {
            this.isVisible = !!message;
            this.errorMessages = message ? message.split('\n') : [];
        });
    }

    closePopup(): void {
        this.errorPopupService.clearError();
    }
}
