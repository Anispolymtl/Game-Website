import { Injectable } from '@angular/core';
import { SERVER_URL } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    private socket: Socket;
    private roomCode: string;
    private errorMessage: string;
    //private response: JoinRoomResponse;

    constructor() {
        this.connect();
    }

    get getRoomCode(): string {
        return this.roomCode;
    }

    get getErrorMessage(): string {
        return this.errorMessage;
    }

    joinRoom(accessCode: string | null, callback: (response: JoinRoomResponse) => void): void {
        console.log('Emitting joinRoom event with accessCode:', accessCode);

        this.socket.emit(SocketEvent.joinRoom, accessCode, (response: JoinRoomResponse) => {
            console.log(response);
            if (response && response.success) {
                this.roomCode = response.roomCode;
                console.log('Response room code:', response.roomCode);
            } else if (response) {
                this.errorMessage = response.error;
                console.log('Error:', response.error);
            } else {
                this.errorMessage = 'No response from server';
            }
            callback(response); // Call the callback with the response
        });
    }

    getRoomResponse(response: JoinRoomResponse) {
        console.log(response);
        if (response && response.success) {
            this.roomCode = response.roomCode;
            console.log(response.roomCode);
        } else if (response) {
            this.errorMessage = response.error;
            console.error(response.error);
        } else {
            console.error('No response from server');
        }
    }

    connect(): void {
        if (!this.isConnected()) {
            this.socket = io(SERVER_URL, { transports: ['websocket'], upgrade: false, reconnection: true, forceNew: true });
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