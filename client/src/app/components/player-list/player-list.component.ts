import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { BoardService } from '@app/services/board/board.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameMode, ItemType } from '@common/constants';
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
    itemType = ItemType;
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
                this.playerList = this.orderPlayerList(players);
            });
        }
        this.socketService.emit(SocketEvent.updatePlayersList);
    }

    private orderPlayerList(playerList: Player[]): Player[] {
        const warriors = playerList.filter(p => p.team === 'WARRIORS');
        const wizards = playerList.filter(p => p.team === 'WIZARDS');
        const others = playerList.filter(p => p.team !== 'WARRIORS' && p.team !== 'WIZARDS');

        const sortBySpeed = (a: Player, b: Player) => b.attributes.speed - a.attributes.speed;

        const sortedWarriors = warriors.sort(sortBySpeed);
        const sortedOthers = others.sort(sortBySpeed);
        const sortedWizards = wizards.sort(sortBySpeed);

        return [
            ...sortedWarriors,
            ...sortedOthers,
            ...sortedWizards
        ];
    }

    ngOnDestroy(): void {
        if (this.playerListSubscription) {
            this.playerListSubscription.unsubscribe();
        }
    }
}
