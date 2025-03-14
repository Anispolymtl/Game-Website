import { Component } from '@angular/core';
import { Router } from '@angular/router';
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

    constructor(
        private readonly router: Router,
        private readonly socketService: SocketClientService,
    ) {}

    async navigateToHome(): Promise<void> {
        this.socketService.emit(SocketEvent.leaveRoom);
        await this.router.navigate(['/home']);
    }
}
