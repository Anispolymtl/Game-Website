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

        this.socketService.on<Player[]>(SocketEvent.updatePlayersList, (players) => {
            // console.log('Receiving new player[]', players);
            if (players) {
                // console.log('List to be updated');
                this.playersList = players;
                // console.log('List updated');
                this.playerListSubject.next(players);
            }
        });

        this.socketService.on<Player>(SocketEvent.updateCurrentPlayer, (player) => {
            if (player) {
                this.currentPlayer = player;
                this.currentPlayerSubject.next(player);
            }
        });
    }

    get getPlayerList(): Player[] {
        return this.playersList;
    }

    get getPlayer(): Player {
        return this.currentPlayer;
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
        // console.log('PlayerService currentplayerId:', this.currentPlayer.id);
    }

    setPlayerList(players: Player[]): void {
        this.playersList = players;
        this.playerListSubject.next(players);
        // console.log('Playerservice list:', this.playersList);
    }

    updateAvatar(player: Player): void {
        // console.log('Player Service avatar call', player);
        this.socketService.emit(SocketEvent.avatarSelected, player);
    }

    checkAvatarAvailability(images: AvatarImage[]): AvatarImage[] {
        const currentPlayersList = [...this.playersList];
        if (!currentPlayersList) {
            return [];
        }
        const takenAvatars = currentPlayersList.filter((player) => player.avatar).map((player) => player.avatar);

        // console.log("CheckAvatarAvailability: ", takenAvatars);
        return images.map((image) => {
            const isTaken = takenAvatars.some((takenAvatar) => {
                const match = takenAvatar === image.link;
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
}
