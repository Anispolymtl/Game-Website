import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AccessCodePopupComponent } from '@app/components/access-code-popup/access-code-popup.component';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';

@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [AccessCodePopupComponent],
})
export class MainPageComponent implements OnInit {
    showJoinGamePopup: boolean;
    readonly title: string = 'DUNGEONS OF MYSTERY';
    private readonly router: Router;
    private readonly socketService: SocketClientService;
    private readonly cdr: ChangeDetectorRef;

    constructor() {
        sessionStorage.removeItem('waitPageVisited');
        sessionStorage.removeItem('creationFormVisited');
        sessionStorage.removeItem('gamePageVisited');

        this.socketService = inject(SocketClientService);
        this.router = inject(Router);
        this.showJoinGamePopup = false;
        this.cdr = inject(ChangeDetectorRef);
    }

    ngOnInit(): void {
        this.socketService.connect();
    }

    navigateToAdminPage(): void {
        this.router.navigate(['/admin-page']);
    }

    navigateToGamePage(): void {
        this.router.navigate(['/game-creation']);
    }

    navigateToJoinPage(): void {
        this.showJoinGamePopup = true;
    }

    cancelJoinGame(event: { isCanceled: boolean }): void {
        this.showJoinGamePopup = !event.isCanceled;
        this.cdr.detectChanges();
    }
}
