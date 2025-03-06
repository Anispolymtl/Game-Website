import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AccessCodePopupComponent } from '@app/components/access-code-popup/access-code-popup.component';

@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [AccessCodePopupComponent],
})
export class MainPageComponent {
    readonly title: string = 'DUNGEONS OF MYSTERY';
    private readonly router: Router;
    public showJoinGamePopup: boolean;
    private readonly cdr: ChangeDetectorRef;

    constructor() {
       this.router = inject(Router);
       this.showJoinGamePopup = false;
       this.cdr = inject(ChangeDetectorRef);
    }

    navigateToAdminPage(): void {
        this.router.navigate(['/admin-page']);
    }

    navigateToGamePage(): void {
        this.router.navigate(['/game-creation']);
    }

    naviguateToJoinPage(): void {
       this.showJoinGamePopup = true;
    }

    cancelJoinGame(event: { isCanceled: boolean }): void {
        this.showJoinGamePopup = !event.isCanceled;
        this.cdr.detectChanges();
    }
}
