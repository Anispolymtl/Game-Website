import { Injectable } from '@angular/core';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { emptyPlayer } from '@common/constants';
import { AvatarImage, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PlayerService {
    playerList$: Observable<Player[]>;
    currentPlayer$: Observable<Player>;

    private currentPlayerSubject = new BehaviorSubject<Player>(emptyPlayer);
    private playerListSubject = new BehaviorSubject<Player[]>([]);

    private playersList: Player[];
    private currentPlayer: Player;

    constructor(private socketService: SocketClientService) {
        this.currentPlayer = emptyPlayer;
        this.playersList = [];

        this.currentPlayer$ = this.currentPlayerSubject.asObservable();
        this.playerList$ = this.playerListSubject.asObservable();
        this.setupSocketListeners();

        this.socketService.on('connect', () => {
            // console.log('Socket reconnected in PlayerService.');
            this.setupSocketListeners();
        });
    }

    get getPlayerList(): Player[] {
        return this.playersList;
    }

    get getPlayer(): Player {
        return this.currentPlayer;
    }

    get getRoomPlayerCount(): number {
        return this.playersList.length;
    }

    getAttributes(): { vie: number; rapidite: number; attaque: number; defense: number } {
        return {
            vie: this.currentPlayer.attributes.health,
            rapidite: this.currentPlayer.attributes.speed,
            attaque: this.currentPlayer.attributes.attack,
            defense: this.currentPlayer.attributes.defense,
        };
    }

    setCurrentPlayer(player: Player): void {
        this.currentPlayer = player;
    }

    setPlayerList(players: Player[]): void {
        this.playersList = players;
        this.playerListSubject.next(players);
    }

    updateAvatar(player: Player): void {
        this.socketService.emit(SocketEvent.avatarSelected, player);
    }

    checkAvatarAvailability(images: AvatarImage[]): AvatarImage[] {
        const currentPlayersList = [...this.playersList];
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
        this.socketService.emit(SocketEvent.validateCurrentPlayer, player);
        // console.log('ValidatePlayer:', player);
    }

    private setupSocketListeners() {
        this.socketService.off(SocketEvent.updatePlayersList, this.updatedPlayerListListener);
        this.socketService.off(SocketEvent.updateCurrentPlayer, this.updateCurrentPlayerListener);

        this.socketService.on(SocketEvent.updatePlayersList, this.updatedPlayerListListener);
        this.socketService.on(SocketEvent.updateCurrentPlayer, this.updateCurrentPlayerListener);
    }

    private updatedPlayerListListener = (players?: Player[]) => {
        console.log('Receiving new player[]', players);
        if (players) {
            this.playersList = players;
            console.log('Receiving new player[]', players);
            console.log('PlayersList updated: ' + JSON.stringify(this.playersList));
            this.playerListSubject.next(players);
        }
    };

    private updateCurrentPlayerListener = (player?: Player) => {
        if (player) {
            // console.log('currentPlayer Updated', player);
            this.currentPlayer = player;
            this.currentPlayerSubject.next(player);
        }
    };
}
