import { Injectable } from '@angular/core';
import { emptyPlayer } from '@common/constants';
import { AvatarImage, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject } from 'rxjs';
import { SocketClientService } from '../socket-client/socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class PlayerService {
    private playersList: Player[];
    private currentPlayer: Player;

    private playerListSubject = new BehaviorSubject<Player[]>([]);
    public playerList$ = this.playerListSubject.asObservable();

    private currentPlayerSubject = new BehaviorSubject<Player>(emptyPlayer);
    public currentPlayer$ = this.currentPlayerSubject.asObservable();

    constructor(private socketService: SocketClientService) {
        this.currentPlayer = emptyPlayer;

        this.socketService.on<Player[]>(SocketEvent.updatedPlayers, (players) => {
            console.log('Receiving new player[]', players);
            if (players) {
                console.log('List to be updated');
                this.playersList = players;
                console.log('List updated');
                this.playerListSubject.next(players);
                
            }
        });
    }


    get getPlayerList(): Player[] {
        return this.playersList;
    }

    get getPlayer(): Player {
        return this.currentPlayer;
    }

    setCurrentPlayer(playerId: string, accessCode: string): void {
        this.currentPlayer.id = playerId;
        this.currentPlayer.roomId = accessCode;
        //console.log('PlayerService currentplayerId:', this.currentPlayer.id);
    }

    setPlayerList(players: Player[]): void {
        this.playersList = players;
        this.playerListSubject.next(players);
        //console.log('Playerservice list:', this.playersList);
    }

    fetchPlayersList(): Player[] {
        this.socketService.emit('QWOLo');
        return this.playersList;
    }

    checkAvatarAvailability(images: AvatarImage[]): AvatarImage[] {
        const currentPlayersList = [...this.playersList];
        const takenAvatars = currentPlayersList.filter(player => player.avatar).map(player => player.avatar);

        console.log("CheckAvatarAvailability: ", takenAvatars);

        return images.map(image => {
            const isTaken = takenAvatars.some(takenAvatar => {
                const match = takenAvatar === image.link;
                return match;
            });

            return {
                ...image,
                isTaken
            };
        });
    }

    updateAvatar(player: Player): void {
        //console.log('Player Service avatar call', player);
        this.socketService.emit(SocketEvent.avatarSelected, player);
    }

    updatePlayer(player: Player): void {

    }

    setPlayer(name: string, avatar: string): void {

    }

    // setPlayer(name: string, avatar: string): void {
    //   //socketservice.emit('setPlayer', {name, avatar});
    // }

    setAttributes(attributes: { vie: number; rapidite: number; attaque: number; defense: number }): void {
        //this.attributes = attributes;
    }

    getAttributes(): { vie: number; rapidite: number; attaque: number; defense: number } {
        return { vie: this.currentPlayer.attributes.health, rapidite: this.currentPlayer.attributes.speed, attaque: this.currentPlayer.attributes.attack, defense: this.currentPlayer.attributes.defense }
    }
}
