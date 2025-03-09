import { Injectable } from '@angular/core';
import { Message, Player } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

const RANDOM_CODE1 = 1000;
const RANDOM_CODE2 = 9000;

@Injectable({
    providedIn: 'root',
})
export class WaitRoomService {
    private accessCode: string;
    private players = new BehaviorSubject<Player[]>([]);
    private messages = new BehaviorSubject<Message[]>([]);

    constructor() {
        this.loadAccessCode();
    }

    addVirtualPlayer(): void {
        const newPlayer = {
            id: this.players.value.length + 1,
            name: `Joueur Virtuel ${this.players.value.length}`,
            avatar: `https://picsum.photos/300/200?random=${this.players.value.length + 1}`,
        };
        this.addPlayer(newPlayer.name, newPlayer.avatar, false);
    }
    getPlayers(): Observable<Player[]> {
        return this.players.asObservable();
    }
    getMessages(): Observable<Message[]> {
        return this.messages.asObservable();
    }

    addPlayer(name: string, avatar: string, isOrganizer: boolean = false): void {
        const newPlayer: Player = {
            id: this.players.value.length + 1,
            name,
            avatar,
            score: 0,
            isOrganizer,
            isVirtual: !isOrganizer,
            isReady: false,
            isPlaying: false,
            isWinner: false,
            attributes: {
                attack: 0,
                defense: 0,
                speed: 0,
                health: 0,
                maxHealth: 0,
                movement: 0,
                action: 0,
                d4: 'Attack',
                d6: 'Defense',
            },
        };
        this.players.next([...this.players.value, newPlayer]);
    }
    getAccessCode(): string {
        return this.accessCode;
    }
    // TEMPORAIRE -->
    addMessage(message: Message): void {
        this.messages.next([...this.messages.value, message]);
    }
    // <---FIN
    private saveAccessCode(): void {
        localStorage.setItem('accessCode', this.accessCode);
    }
    private generateAccessCode(): string {
        this.accessCode = Math.floor(RANDOM_CODE1 + Math.random() * RANDOM_CODE2).toString();
        this.saveAccessCode();
        return this.accessCode;
    }

    private loadAccessCode(): void {
        const storedAccessCode = localStorage.getItem('accessCode');
        this.accessCode = storedAccessCode || this.generateAccessCode();
    }
}
