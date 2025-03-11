import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { SocketEvent } from '@common/socket-events';

@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [],
})
export class MainPageComponent {
    readonly title: string;
    private readonly router: Router;

    // TEMP
    private readonly gameplayService: GameplayManagerService;
    private readonly socketService: SocketClientService;

    constructor() {
        this.router = inject(Router);
        this.socketService = inject(SocketClientService);

        this.gameplayService = inject(GameplayManagerService);
        this.gameplayService.handleTileAction({} as TileClickEvent);
        setTimeout(() => {
            console.log('start-game 1');
            this.socketService.emit(SocketEvent.startGame);
        }, 2000);
    }

    navigateToAdminPage(): void {
        this.router.navigate(['/admin-page']);
    }

    navigateToGamePage(): void {
        this.router.navigate(['/game-creation']);
    }

    naviguateToJoinPage(): void {
        this.router.navigate(['/game']);
    }
}
