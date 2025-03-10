import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { PlayerChatComponent } from '@app/components/player-chat/player-chat.component';
import { PlayerInfoComponent } from '@app/components/player-info/player-info.component';
import { PlayerInventoryComponent } from '@app/components/player-inventory/player-inventory.component';
import { PlayerListComponent } from '@app/components/player-list/player-list.component';
import { PlayerTimerComponent } from '@app/components/player-timer/player-timer.component';
import { BoardService } from '@app/services/board/board.service';
//import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
import { GameMode, ItemType, TileType } from '@common/constants';
import { BoardTile, GameInfo } from '@common/interfaces';

@Component({
    selector: 'app-game-page',
    imports: [
        CommonModule, 
        BoardContainerComponent,
        PlayerInfoComponent,
        PlayerInventoryComponent,
        PlayerListComponent,
        PlayerChatComponent,
        PlayerTimerComponent, 
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent implements OnInit {

    constructor(private boardService: BoardService) {
        const board: BoardTile[][] = Array.from({ length: 10 }, () =>
            Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }) as BoardTile),
        );

        board[5][4].type = TileType.WALL;
        board[3][4].type = TileType.WATER;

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

    ngOnInit() {
        this.boardService.updateAvatar({ x: 4, y: 4 }, 1);
        this.boardService.updateIsHighlighted({ x: 5, y: 4 }, true);
        this.boardService.updateIsHighlighted({ x: 5, y: 3 }, true);
        this.boardService.updateIsHighlighted({ x: 5, y: 5 }, true);
        this.boardService.updateIsHighlighted({ x: 4, y: 3 }, true);
        this.boardService.updateIsHighlighted({ x: 6, y: 4 }, true);
        this.boardService.updateIsPath({ x: 6, y: 4 }, true);
    }
}