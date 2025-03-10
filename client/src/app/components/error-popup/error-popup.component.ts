import { Component } from '@angular/core';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { Observable } from 'rxjs';
import { Log } from '@common/interfaces';

@Component({
    selector: 'app-error-popup',
    imports: [],
    templateUrl: './error-popup.component.html',
    styleUrl: './error-popup.component.scss',
})
export class ErrorPopupComponent {
    errorLog$: Observable<Log>;
    isVisible = false;
    errorLog: Log = { title: '', errors: [] };

    constructor(private errorPopupService: ErrorPopupService) {
        this.errorLog$ = this.errorPopupService.errorLog$;
        this.errorLog$.subscribe((log) => {
            this.isVisible = log.errors.length > 0;
            this.errorLog = log;
        });
    }

    closePopup(): void {
        this.errorPopupService.clearError();
    }
}
