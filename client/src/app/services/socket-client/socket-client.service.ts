import { Injectable } from '@angular/core';
import { SERVER_URL } from '@common/constants';
import { SocketEvent } from '@common/socket-events';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    private isConnected: boolean;
    private socket: Socket;

    constructor() {
        this.isConnected = false;
    }

    joinRoom(accessCode: string | null): void {
        this.emit(SocketEvent.joinRoom, accessCode, (id: string | null) => {
            // console.log(id);
        });
    }
    connect(): void {
        if (!this.isConnected) {
            this.socket = io(SERVER_URL, { transports: ['websocket'] });
            this.isConnected = true;
        }
    }

    disconnect(): void {
        if (this.isConnected) {
            this.socket.disconnect();
        }
    }

    on<T>(event: string, action: (data?: T) => void): void {
        if (this.isConnected) {
            this.socket.on(event, action);
        }
    }

    emit<T>(event: string, data?: T, callback?: Function): void {
        if (this.isConnected) {
            this.socket.emit(event, ...[data, callback].filter((x) => x));
        }
    }
}
