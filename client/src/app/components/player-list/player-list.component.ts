import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { BoardService } from '@app/services/board/board.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameMode } from '@common/constants';
import { Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-player-list',
    imports: [CommonModule],
    templateUrl: './player-list.component.html',
    styleUrl: './player-list.component.scss',
})
export class PlayerListComponent implements OnInit, OnDestroy {
    gameSize: [number, number];
    playerList: Player[];
    orderedPlayerList: Player[];
    isCtfMode: boolean;
    private playerListSubscription: Subscription;

    constructor(
        private readonly playerService: PlayerService,
        private readonly boardService: BoardService,
        private readonly socketService: SocketClientService,
    ) {
        this.playerList = playerService.getPlayerList;
        this.isCtfMode = this.boardService.gameMode === GameMode.CTF;
    }

    ngOnInit() {
        this.gameSize = this.boardService.size;
        if (!this.playerListSubscription) {
            this.playerListSubscription = this.playerService.playerList$.subscribe((players) => {
                this.playerList = players;
            });
        }
        // doit changer ca ici.
        this.socketService.emit(SocketEvent.updatePlayersList);
    }

    ngOnDestroy(): void {
        if (this.playerListSubscription) {
            this.playerListSubscription.unsubscribe();
        }
    }

    orderPlayerList(playerList: Player[]): Player[] {
        const playersArray = [...playerList];

        return playersArray.sort((a, b) => {
            if (a.attributes.speed !== b.attributes.speed) {
                return b.attributes.speed - a.attributes.speed;
            } else {
                const aRandom = a.attributes.randomValue ?? Math.random();
                const bRandom = b.attributes.randomValue ?? Math.random();
                return aRandom - bRandom;
            }
        });
    }
}
