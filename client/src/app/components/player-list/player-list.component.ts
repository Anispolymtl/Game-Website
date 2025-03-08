import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BoardService } from '@app/services/board/board.service';
import { Player } from '@common/interfaces';
import { PlayerService } from '@app/services/player/player.service';

@Component({
    selector: 'app-player-list',
    imports: [CommonModule],
    templateUrl: './player-list.component.html',
    styleUrl: './player-list.component.scss',
})
export class PlayerListComponent implements OnInit {
    boardService = inject(BoardService);
    playerService = inject(PlayerService);
    gameSize: [number, number];

    playerList: Player[] = this.playerService.getPlayerList;

    ngOnInit() {
        this.gameSize = this.boardService.size;
    }
}
