import { Component, inject } from '@angular/core';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { PlayerChatComponent } from '@app/components/player-chat/player-chat.component';
import { PlayerInfoComponent } from '@app/components/player-info/player-info.component';
import { PlayerInventoryComponent } from '@app/components/player-inventory/player-inventory.component';
import { PlayerListComponent } from '@app/components/player-list/player-list.component';
import { PlayerTimerComponent } from '@app/components/player-timer/player-timer.component';
import { BoardService } from '@app/services/board/board.service';
import { GameMode, ItemType, TileType } from '@common/constants';
import { BoardTile, GameInfo } from '@common/interfaces';

@Component({
    selector: 'app-game-page',
    imports: [BoardContainerComponent, PlayerInfoComponent, PlayerInventoryComponent, PlayerListComponent, PlayerChatComponent, PlayerTimerComponent],
    templateUrl: './game-page.component.html',
    styleUrl: './game-page.component.scss',
})
export class GamePageComponent {
    boardService = inject(BoardService);

    constructor() {
        const board: BoardTile[][] = Array.from({ length: 10 }, () =>
            Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }))
        );

        const testBoard: GameInfo = {
            name: 'Worked!!!!!!!!!!!!!!!!!',
            description: 'A fun puzzle game where players place tiles to complete patterns.',
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: false,
            size: 'SMALL',
            board,
        };

        this.boardService.loadBoard(testBoard);
    }
}
