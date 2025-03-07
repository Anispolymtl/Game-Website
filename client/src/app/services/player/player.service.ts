import { Injectable, OnInit } from '@angular/core';
import { Player } from '@common/interfaces';
import { SocketClientService } from '../socket-client/socket-client.service';
import { emptyPlayer } from '@common/constants';

@Injectable({
    providedIn: 'root',
})
export class PlayerService implements OnInit {
    private playersList: Player[];
    private currentPlayer: Player;

    constructor(private socketService: SocketClientService) {
        this.currentPlayer = emptyPlayer;
        this.playersList = [];
    }

    ngOnInit() {
        this.socketService.playerList$.subscribe(players => {
            this.playersList = players;
        });
    }

    get getPlayerList(): Player[] {
        return this.playersList;
    }

    get getPlayer(): Player {
        return this.currentPlayer;
    }

    setPlayerId(playerId: string): void {
        this.currentPlayer.id = playerId;
        console.log('PlayerService currentplayerId:', this.currentPlayer.id);
    }

    setPlayerList(players: Player[]): void {
        this.playersList = players;
        console.log('Playerservice list:', this.playersList);
    }

    getPlayersList(): Player[] {
        this.socketService.emit('QWOLo');
        return this.playersList;
    }

    updateAvatar() {
        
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
        return {vie: this.currentPlayer.attributes.health , rapidite: this.currentPlayer.attributes.speed, attaque: this.currentPlayer.attributes.attack, defense:this.currentPlayer.attributes.defense}
    }
}
