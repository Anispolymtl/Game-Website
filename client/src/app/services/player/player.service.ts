import { Injectable } from '@angular/core';
import { DOptions } from '@common/constants';
import { Player } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class PlayerService {
    playerName: string;
    avatar: string;
    attributes: { vie: number; rapidite: number; attaque: number; defense: number };

    private playerList: Player[] = [
        {
            name: 'Joueur Organisateur',
            avatar: 3,
            score: 2,
            isOrganizer: true,
            isVirtual: false,
            isReady: true,
            isPlaying: true,
            isWinner: false,
            attributes: {
                health: 4,
                attack: 6,
                defense: 5,
                speed: 4,
                maxHealth: 8,
                movement: 5,
                action: 4,
                d4: DOptions.ATTACK,
                d6: DOptions.DEFENSE,
            },
        },
        {
            name: 'Joueur 2',
            avatar: 2,
            score: 0,
            isOrganizer: false,
            isVirtual: false,
            isReady: true,
            isPlaying: false,
            isWinner: false,
            attributes: {
                health: 5,
                attack: 4,
                defense: 6,
                speed: 5,
                maxHealth: 8,
                movement: 5,
                action: 4,
                d4: DOptions.ATTACK,
                d6: DOptions.DEFENSE,
            },
        },
        {
            name: 'Joueur 3',
            avatar: 1,
            score: 1,
            isOrganizer: false,
            isVirtual: false,
            isReady: true,
            isPlaying: false,
            isWinner: false,
            attributes: {
                health: 5,
                attack: 4,
                defense: 6,
                speed: 5,
                maxHealth: 8,
                movement: 5,
                action: 4,
                d4: DOptions.ATTACK,
                d6: DOptions.DEFENSE,
            },
        },
        {
            name: 'Joueur 4',
            avatar: 0,
            score: 0,
            isOrganizer: false,
            isVirtual: false,
            isReady: true,
            isPlaying: false,
            isWinner: false,
            attributes: {
                health: 5,
                attack: 4,
                defense: 6,
                speed: 5,
                maxHealth: 8,
                movement: 5,
                action: 4,
                d4: DOptions.ATTACK,
                d6: DOptions.DEFENSE,
            },
        },
        {
            name: 'Joueur 5',
            avatar: 0,
            score: 2,
            isOrganizer: false,
            isVirtual: false,
            isReady: true,
            isPlaying: false,
            isWinner: false,
            attributes: {
                health: 5,
                attack: 4,
                defense: 6,
                speed: 5,
                maxHealth: 8,
                movement: 5,
                action: 4,
                d4: DOptions.ATTACK,
                d6: DOptions.DEFENSE,
            },
        },
        {
            name: 'Joueur 6',
            avatar: 0,
            score: 0,
            isOrganizer: false,
            isVirtual: false,
            isReady: true,
            isPlaying: false,
            isWinner: false,
            attributes: {
                health: 5,
                attack: 4,
                defense: 6,
                speed: 5,
                maxHealth: 8,
                movement: 5,
                action: 4,
                d4: DOptions.ATTACK,
                d6: DOptions.DEFENSE,
            },
        },
    ];

    private currentPlayer: Player = this.playerList[0];

    constructor() {
        this.playerName = '';
        this.avatar = '';
        this.attributes = {
            vie: 4,
            rapidite: 4,
            attaque: 4,
            defense: 4,
        };
    }

    get playersList(): Player[] {
        return this.playerList;
    }

    get player(): Player {
        return this.currentPlayer;
    }

    getPlayers(): Player[] {
        // socketService.emit('getPlayers');
        return this.playerList;
    }

    setPlayer(name: string, avatar: string): void {
        this.playerName = name;
        this.avatar = avatar;
    }

    // setPlayer(name: string, avatar: string): void {
    //   //socketservice.emit('setPlayer', {name, avatar});
    // }

    setAttributes(attributes: { vie: number; rapidite: number; attaque: number; defense: number }): void {
        this.attributes = attributes;
    }

    getAttributes(): { vie: number; rapidite: number; attaque: number; defense: number } {
        return this.attributes;
    }
}
