import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { SocketEvent } from '@common/socket-events';

@Component({
    selector: 'app-header',
    imports: [],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss',
})
export class HeaderComponent {
    readonly title: string = 'DUNGEONS OF MYSTERY';

    private readonly router: Router;
    private readonly socketService: SocketClientService;
    private readonly notificationService: NotificationPopupService;

    constructor() {
        this.router = inject(Router);
        this.socketService = inject(SocketClientService);
        this.notificationService = inject(NotificationPopupService);
    }

    async navigateToHome(): Promise<void> {
        this.socketService.emit(SocketEvent.leaveRoom);
        await this.router.navigate(['/home']);
        this.notificationService.clearError();
    }
}
