import { Component } from '@angular/core';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { ErrorPopupComponent } from '@app/components/error-popup/error-popup.component';
import { PlayerChatComponent } from '@app/components/player-chat/player-chat.component';
import { PlayerInfoComponent } from '@app/components/player-info/player-info.component';
import { PlayerInventoryComponent } from '@app/components/player-inventory/player-inventory.component';
import { PlayerListComponent } from '@app/components/player-list/player-list.component';
import { PlayerTimerComponent } from '@app/components/player-timer/player-timer.component';

@Component({
    selector: 'app-game-page',
    imports: [
        BoardContainerComponent,
        PlayerInfoComponent,
        PlayerInventoryComponent,
        PlayerListComponent,
        PlayerChatComponent,
        PlayerTimerComponent,
        ErrorPopupComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent /* implements OnInit */ {
    // private readonly boardService: BoardService;
    // TEMP FOR TESTS
    // private readonly communicationService: CommunicationService;
    // constructor() {
    // this.boardService = inject(BoardService);
    // this.communicationService = inject(CommunicationService);
    // this.communicationService.getGame('67ce5c6fc16e69779823d0f9').subscribe((gameInfo: GameInfo) => {
    //     this.boardService.loadBoard(gameInfo);
    // });
    // }
    // ngOnInit() {
    //     this.boardService.updateAvatar({ x: 4, y: 4 }, 1);
    // }
}
