import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ErrorPopupComponent } from '@app/components/error-popup/error-popup.component';
import { GameInfoTileComponent } from '@app/components/game-info-tile/game-info-tile.component';
import { CommunicationService } from '@app/services/communication/communication.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameInfo } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-game-creation-page',
    standalone: true,
    imports: [RouterLink, CommonModule, GameInfoTileComponent, ErrorPopupComponent],
    templateUrl: './game-creation-page.component.html',
    styleUrls: ['./game-creation-page.component.scss'],
})
export class GameCreationPageComponent implements OnInit, OnDestroy {
    games: GameInfo[];
    selectedGame: GameInfo | null = null;

    private loadGamesSubscription: Subscription;

    constructor(
        private readonly commsService: CommunicationService,
        private readonly socketService: SocketClientService,
        private readonly router: Router,
        private readonly playerService: PlayerService,
    ) {
        this.games = [];
        this.selectedGame = null;
        this.socketService.on(SocketEvent.roomJoined, this.roomUpdateListener);
        this.socketService.on(SocketEvent.updateCurrentPlayer, this.playerUpdateListener);
    }

    ngOnInit(): void {
        this.loadGames();
    }

    ngOnDestroy(): void {
        this.loadGamesSubscription.unsubscribe();
        this.socketService.off(SocketEvent.roomJoined, this.roomUpdateListener);
        this.socketService.off(SocketEvent.updateCurrentPlayer, this.playerUpdateListener);
    }

    onGameSelect(game: GameInfo): void {
        this.selectedGame = game;
        this.createGame(game);
    }

    onGameSelectInvalid() {
        // show error: game unavailable ici
        this.loadGames();
    }

    async createGame(game: GameInfo): Promise<void> {
        await this.socketService.joinRoom(null);
        this.socketService.emit(SocketEvent.gameCreated, game);
        // send the game info emit to set the board with selected-game
    }
    // TO MODIFY WITH INTERFACE
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private roomUpdateListener = (data: any) => {
        // console.log('roomUpdateListener');
        if (data && data.action === 'joined') {
            this.playerService.setPlayerList(data.playerList);
            if (this.router.url === '/game-creation') {
                this.router.navigate(['/creation-form']);
            }
        }
    };
    // TO MODIFY WITH INTERFACE
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private playerUpdateListener = (data: any) => {
        // console.log('PlayerUpdateListener');
        if (data && data.action === 'currentPlayerUpdated') {
            this.playerService.setCurrentPlayer(data.player);
        }
    };

    private loadGames(): void {
        this.loadGamesSubscription = this.commsService.getAllGames(true).subscribe((serverGames) => {
            this.games = serverGames;
        });
    }
}
