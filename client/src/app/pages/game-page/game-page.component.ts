import { Component, inject, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { PlayerChatComponent } from '@app/components/player-chat/player-chat.component';
import { PlayerInfoComponent } from '@app/components/player-info/player-info.component';
import { PlayerInventoryComponent } from '@app/components/player-inventory/player-inventory.component';
import { PlayerListComponent } from '@app/components/player-list/player-list.component';
import { PlayerTimerComponent } from '@app/components/player-timer/player-timer.component';

@Component({
    selector: 'app-game-page',
    imports: [BoardContainerComponent, PlayerInfoComponent, PlayerInventoryComponent, PlayerListComponent, PlayerChatComponent, PlayerTimerComponent],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent implements OnDestroy /* implements OnInit */ {
    // private readonly boardService: BoardService;
    private readonly router: Router;
    // TEMP FOR TESTS
    constructor() {
        this.router = inject(Router);

        // this.boardService = inject(BoardService);
        // this.communicationService = inject(CommunicationService);
        // this.communicationService.getGame('67ce5c6fc16e69779823d0f9').subscribe((gameInfo: GameInfo) => {
        //     this.boardService.loadBoard(gameInfo);
        // });
        if (!localStorage.getItem('gamePageVisited')) {
            localStorage.setItem('gamePageVisited', 'true');
        } else {
            this.router.navigate(['/home']);
        }
    }
    // ngOnInit() {
    //     this.boardService.updateAvatar({ x: 4, y: 4 }, 1);
    // }

    ngOnDestroy() {
        localStorage.removeItem('gamePageVisited');
    }
}
