import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';

@Component({
    selector: 'app-header',
    imports: [],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss',
})
export class HeaderComponent {
    readonly title: string = 'DUNGEONS OF MYSTERY';

    constructor(private readonly router: Router, private readonly socketService: SocketClientService) {}

    navigateToHome() {
        this.socketService.disconnect();
        this.router.navigate([`/home`]);
        this.socketService.connect();
    }
}
