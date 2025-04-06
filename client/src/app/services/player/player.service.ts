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
    maxPlayers: number;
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
        this.currentPlayerSubject.next(player);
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
    }

    isAllPlayersReady(): boolean {
        return this.playersList.every((player: Player) => player.isReady);
    }

    private setupSocketListeners() {
        this.socketService.off(SocketEvent.updatePlayersList, this.updatedPlayerListListener);
        this.socketService.off(SocketEvent.updateCurrentPlayer, this.updateCurrentPlayerListener);
        this.socketService.off(SocketEvent.scoreIncreased, this.increaseScoreListener);

        this.socketService.on(SocketEvent.updatePlayersList, this.updatedPlayerListListener);
        this.socketService.on(SocketEvent.updateCurrentPlayer, this.updateCurrentPlayerListener);
        this.socketService.on(SocketEvent.scoreIncreased, this.increaseScoreListener);
    }

    private updatedPlayerListListener = (players?: Player[]) => {
        if (players) {
            this.playersList = players;
            this.playerListSubject.next(players);
        }
    };

    private updateCurrentPlayerListener = (player?: Player) => {
        if (player) {
            // S'assurer que tous les attributs sont copiés, y compris hasFlag
            this.currentPlayer = {
                ...player,
                hasFlag: player.hasFlag, // Explicitement copier hasFlag
            };
            this.currentPlayerSubject.next(this.currentPlayer);

            // Mettre également à jour le joueur dans la liste des joueurs
            const playerIndex = this.playersList.findIndex((p) => p.id === player.id);
            if (playerIndex !== -1) {
                this.playersList[playerIndex] = {
                    ...player,
                    hasFlag: player.hasFlag,
                };
                this.playerListSubject.next([...this.playersList]);
            }
        }
    };

    private increaseScoreListener = (playerName: string) => {
        const scoringPlayer = this.playersList.find((player: Player) => player.name === playerName);

        if (scoringPlayer) {
            scoringPlayer.score++;
            this.playerListSubject.next(this.playersList);
        }
    };
}
