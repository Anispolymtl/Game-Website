import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GameInfoTileComponent } from '@app/components/game-info-tile/game-info-tile.component';
import { NotificationPopupComponent } from '@app/components/notification-popup/notification-popup.component';
import { CommunicationService } from '@app/services/communication/communication.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameInfo, JoinRoomResponse, Log, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-game-creation-page',
    standalone: true,
    imports: [RouterLink, CommonModule, GameInfoTileComponent, NotificationPopupComponent],
    templateUrl: './game-creation-page.component.html',
    styleUrls: ['./game-creation-page.component.scss'],
})
export class GameCreationPageComponent implements OnInit, OnDestroy {
    games: GameInfo[];
    selectedGame: GameInfo | null;

    private loadGamesSubscription: Subscription;
    private readonly commsService: CommunicationService;
    private readonly socketService: SocketClientService;
    private readonly router: Router;
    private readonly playerService: PlayerService;
    private readonly errorService: NotificationPopupService;

    constructor() {
        this.commsService = inject(CommunicationService);
        this.socketService = inject(SocketClientService);
        this.router = inject(Router);
        this.playerService = inject(PlayerService);
        this.games = [];
        this.selectedGame = null;
        this.socketService.on(SocketEvent.RoomJoined, this.roomUpdateListener);
        this.socketService.on(SocketEvent.UpdateCurrentPlayer, this.playerUpdateListener);
    }

    ngOnInit(): void {
        this.loadGames();
    }

    ngOnDestroy(): void {
        this.loadGamesSubscription.unsubscribe();
        this.socketService.off(SocketEvent.RoomJoined, this.roomUpdateListener);
        this.socketService.off(SocketEvent.UpdateCurrentPlayer, this.playerUpdateListener);
    }

    async onGameSelect(game: GameInfo): Promise<void> {
        this.selectedGame = game;
        this.createGame(game);
    }

    onGameSelectInvalid() {
        this.errorService.showError(this.setError("Ce jeux n'est plus disponnible", 'Veuillez choisir un autre jeux'));
        this.loadGames();
    }

    private createGame(game: GameInfo): void {
        this.socketService.emit(SocketEvent.CreateRoom, game._id, (maxPlayers: number) => {
            if (maxPlayers) {
                this.playerService.maxPlayers = maxPlayers;
            }
        });
    }

    private loadGames(): void {
        this.loadGamesSubscription = this.commsService.getAllGames(true).subscribe((serverGames) => {
            this.games = serverGames;
        });
    }

    private roomUpdateListener = (response?: JoinRoomResponse) => {
        if (response && response.success && this.router.url === '/game-creation') {
            this.router.navigate(['/creation-form']);
        }
    };

    private playerUpdateListener = (player?: Player) => {
        if (player) {
            this.playerService.setCurrentPlayer(player);
        }
    };

    private setError(title: string, error: string): Log {
        const errors: string[] = [];
        errors.push(error);
        const errorLog: Log = {
            title,
            errors,
        };
        return errorLog;
    }
}
