import { Injectable } from '@angular/core';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { DiceOption } from '@common/constants';
import { Message, Player } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WaitRoomService {
    private accessCode: string;
    private players = new BehaviorSubject<Player[]>([]);
    private messages = new BehaviorSubject<Message[]>([]);

    constructor(private socketClientService: SocketClientService) {
        this.loadAccessCode();
    }

    set setAccessCode(accessCode: string) {
        this.accessCode = accessCode;
    }

    addVirtualPlayer(): void {
        const newPlayer: Player = {
            id: '',
            name: `Joueur Virtuel ${this.players.value.length}`,
            avatar: `https://picsum.photos/300/200?random=${this.players.value.length + 1}`,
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
                d4: DiceOption.ATTACK,
                d6: DiceOption.DEFENSE,
            },
        };
        this.addPlayer(newPlayer);
    }

    getPlayers(): Observable<Player[]> {
        return this.players.asObservable();
    }

    getMessages(): Observable<Message[]> {
        return this.messages.asObservable();
    }

    addPlayer(player: Player): void {
        this.players.next([...this.players.value, player]);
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

    private generateAccessCode(): void {
        this.socketClientService.emit('generateAccessCode', {}, (response?: string) => {
            if (response) {
                const parsedResponse = JSON.parse(response);
                this.accessCode = parsedResponse.accessCode;
                this.saveAccessCode();
            }
        });
    }

    private loadAccessCode(): void {
        const storedAccessCode = localStorage.getItem('accessCode');
        if (storedAccessCode) {
            this.accessCode = storedAccessCode;
        } else {
            this.generateAccessCode();
        }
    }
}
