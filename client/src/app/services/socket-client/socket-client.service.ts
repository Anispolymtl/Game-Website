import { Injectable } from '@angular/core';
import { SERVER_URL } from '@common/constants';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject } from 'rxjs';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    private socket: Socket;
    private roomCode: string;
    private errorMessage: string;
    private playerListSubject = new BehaviorSubject<Player[]>([]);
  
    public playerList$ = this.playerListSubject.asObservable();

    constructor() {
        this.connect();
        this.errorMessage = '';
        this.roomCode = '';
        this.socket.on('players-updated', (players) => {
            this.playerListSubject.next(players);
        });
    }

    get getRoomCode(): string {
        return this.roomCode;
    }

    get getErrorMessage(): string {
        return this.errorMessage;
    }

    get getClientId(): string {
        return this.socket.id as string;
    }

    async joinRoom(accessCode: string | null): Promise<void> {
        console.log('Emitting joinRoom event with accessCode:', accessCode);

        return new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Server connection timeout - no response received'));
            }, 5000);

            try {
                this.socket.emit(SocketEvent.joinRoom, accessCode, (response: JoinRoomResponse) => {
                    clearTimeout(timeout);
                    console.log('Callback function', response);
                    if (response && response.success) {
                        this.errorMessage = response.error;
                        this.roomCode = response.roomCode;
                        resolve();
                    } else {
                        this.roomCode = response.roomCode;
                        reject(new Error(response.error));
                    }
                });
            } catch (error) {
                clearTimeout(timeout);
                reject(new Error('Failed to connect to server'));
            }
        })
    }

    // async getPlayerList(accessCode: string): Promise<Player[]> {

    // }

    connect(): void {
        if (!this.isConnected()) {
            this.socket = io(SERVER_URL, { transports: ['websocket'], upgrade: false, reconnection: false, forceNew: true });
        }
    }

    disconnect(): void {
        if (this.isConnected()) {
            this.socket.disconnect();
        }
    }

    on<T>(event: string, action: (data?: T) => void): void {
        if (this.isConnected()) {
            this.socket.on(event, action);
        }
    }

    emit<T>(event: string, data?: T, callback?: (response?: string) => void): void {
        if (this.isConnected()) {
            this.socket.emit(event, ...[data, callback].filter((x) => x));
        }
    }

    //   private onRoomUpdate(callback: (data: any) => void): void {
    //     this.on('roomUpdated', callback);
    //   }

    private isConnected(): boolean {
        return this.socket && this.socket.connected;
    }
}