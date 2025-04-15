import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { BoardService } from '@app/services/board/board.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameMode } from '@common/enums';
import { Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-player-list',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './player-list.component.html',
    styleUrl: './player-list.component.scss',
})
export class PlayerListComponent implements OnInit, OnDestroy {
    gameSize: [number, number];
    playerList: Player[];
    isCtfMode: boolean;

    private playerListSubscription: Subscription;

    private readonly playerService: PlayerService;
    private readonly boardService: BoardService;
    private readonly socketService: SocketClientService;

    constructor() {
        this.playerService = inject(PlayerService);
        this.boardService = inject(BoardService);
        this.socketService = inject(SocketClientService);
        this.playerList = this.playerService.getPlayerList;
        this.isCtfMode = this.boardService.gameMode === GameMode.CTF;
    }

    ngOnInit(): void {
        this.gameSize = this.boardService.size;
        if (!this.playerListSubscription) {
            this.playerListSubscription = this.playerService.playerList$.subscribe((players) => {
                this.playerList = players;
            });
        }
        this.socketService.emit(SocketEvent.UpdatePlayersList);
    }

    ngOnDestroy(): void {
        if (this.playerListSubscription) {
            this.playerListSubscription.unsubscribe();
        }
    }
}
