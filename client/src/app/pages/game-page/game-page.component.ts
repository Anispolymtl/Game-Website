import { Component, inject } from '@angular/core';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { PlayerChatComponent } from '@app/components/player-chat/player-chat.component';
import { PlayerInfoComponent } from '@app/components/player-info/player-info.component';
import { PlayerInventoryComponent } from '@app/components/player-inventory/player-inventory.component';
import { PlayerListComponent } from '@app/components/player-list/player-list.component';
import { BoardService } from '@app/services/board/board.service';
import { GameMode } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { PlayerTimerComponent } from '@app/components/player-timer/player-timer.component';

@Component({
    selector: 'app-game-page',
    imports: [BoardContainerComponent, PlayerInfoComponent, PlayerInventoryComponent, PlayerListComponent, PlayerChatComponent, PlayerTimerComponent],
    templateUrl: './game-page.component.html',
    styleUrl: './game-page.component.scss',
})
export class GamePageComponent {
    boardService = inject(BoardService);

    testBoard: GameInfo = {
        name: 'Worked!!!!!!!!!!!!!!!!!',
        description: 'A fun puzzle game where players place tiles to complete patterns.',
        gameMode: GameMode.NORMAL,
        modifDate: new Date(),
        visibility: false,
        size: 'SMALL',
        board: [
            [
                { type: 0, item: 7 },
                { type: 0, item: 8 },
                { type: 0, item: 7 },
                { type: 0, item: 8 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
            [
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
                { type: 0, item: 0 },
            ],
        ],
    };

    constructor() {
        this.boardService.loadBoard(this.testBoard);
    }
}
