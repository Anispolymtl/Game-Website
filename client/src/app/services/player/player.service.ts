import { Injectable } from '@angular/core';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { EMPTY_PLAYER } from '@common/constants';
import { AvatarImage, Player, PlayerAttributes } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PlayerService {
    maxPlayers: number;
    playerList$: Observable<Player[]>;
    currentPlayer$: Observable<Player>;

    private _currentPlayerSubject = new BehaviorSubject<Player>(EMPTY_PLAYER);
    private _playerListSubject = new BehaviorSubject<Player[]>([]);

    private _playersList: Player[];
    private _currentPlayer: Player;

    constructor(private socketService: SocketClientService) {
        this._currentPlayer = EMPTY_PLAYER;
        this._playersList = [];

        this.currentPlayer$ = this._currentPlayerSubject.asObservable();
        this.playerList$ = this._playerListSubject.asObservable();
        this.setupSocketListeners();

        this.socketService.on('connect', () => {
            this.setupSocketListeners();
        });
    }

    get getPlayerList(): Player[] {
        return this._playersList;
    }

    get getPlayer(): Player {
        return this._currentPlayer;
    }

    get getRoomPlayerCount(): number {
        return this._playersList.length;
    }

    getAttributes(): Partial<PlayerAttributes> {
        return {
            health: this._currentPlayer.attributes.health,
            speed: this._currentPlayer.attributes.speed,
            attack: this._currentPlayer.attributes.attack,
            defense: this._currentPlayer.attributes.defense,
        };
    }

    setCurrentPlayer(player: Player): void {
        this._currentPlayer = player;
        this._currentPlayerSubject.next(player);
    }

    setPlayerList(players: Player[]): void {
        this._playersList = players;
        this._playerListSubject.next(players);
    }

    updateAvatar(player: Player): void {
        this.socketService.emit(SocketEvent.AvatarSelected, player);
    }

    checkAvatarAvailability(images: AvatarImage[]): AvatarImage[] {
        const currentPlayersList = [...this._playersList];
        if (!currentPlayersList) {
            return [];
        }
        const takenAvatars = currentPlayersList.filter((player) => player.avatar !== undefined).map((player) => player.avatar);

        return images.map((image) => {
            const isTaken = takenAvatars.some((takenAvatar) => {
                const match = takenAvatar === image.index;
                return match;
            });

            return {
                ...image,
                isTaken,
            };
        });
    }

    validatePlayer(player: Player): void {
        this.socketService.emit(SocketEvent.ValidateCurrentPlayer, player);
    }

    isAllPlayersReady(): boolean {
        return this._playersList.every((player: Player) => player.isReady);
    }

    private setupSocketListeners() {
        this.socketService.off(SocketEvent.UpdatePlayersList, this.updatedPlayerListListener);
        this.socketService.off(SocketEvent.UpdateCurrentPlayer, this.updateCurrentPlayerListener);
        this.socketService.off(SocketEvent.ScoreIncreased, this.increaseScoreListener);

        this.socketService.on(SocketEvent.UpdatePlayersList, this.updatedPlayerListListener);
        this.socketService.on(SocketEvent.UpdateCurrentPlayer, this.updateCurrentPlayerListener);
        this.socketService.on(SocketEvent.ScoreIncreased, this.increaseScoreListener);
    }

    private updatedPlayerListListener = (players?: Player[]) => {
        if (players) {
            this._playersList = players;
            this._playerListSubject.next(players);
        }
    };

    private updateCurrentPlayerListener = (player?: Player) => {
        if (player) {
            this._currentPlayer = player;
            this._currentPlayerSubject.next(player);
        }
    };

    private increaseScoreListener = (playerName: string) => {
        const scoringPlayer = this._playersList.find((player: Player) => player.name === playerName);

        if (scoringPlayer) {
            scoringPlayer.score++;
            this._playerListSubject.next(this._playersList);
        }
    };
}
