import { Injectable } from '@angular/core';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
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
      isOrganizer,
      score: 0, // Assuming default score is 0
      isVirtual: false, // Assuming default is not virtual
      isReady: false, // Assuming default is not ready
      isPlaying: false, // Assuming default is not playing
      isWinner: false, // Assuming default is not winner
      attributes: {
        attack: 0, // Default values for PlayerAttributes
        defense: 0,
        speed: 0,
        health: 100,
        maxHealth: 100,
        movement: 0,
        action: 0,
        d4: 'Attack',
        d6: 'Attack',
      },
    };
    this.players.next([...this.players.value, newPlayer]);
  }

  addMessage(message: Message): void {
    this.messages.next([...this.messages.value, message]);
  }

  getAccessCode(): string {
    return this.accessCode;
  }

  private saveAccessCode(): void {
    sessionStorage.setItem('accessCode', this.accessCode);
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