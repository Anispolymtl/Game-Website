import { Injectable } from '@angular/core';
import { SERVER_URL } from '@common/constants';
import { SocketEvent } from '@common/socket-events';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    constructor(private socket: Socket) {}
    joinRoom(accessCode: string | null): void {
        this.emit(SocketEvent.joinRoom, accessCode, (id: string | null) => {
            // commented for testing purposes
            // console.log(id);
        });
    }
    connect(): void {
        if (this.socket && this.socket.connected) {
            this.socket = io(SERVER_URL, { transports: ['websocket'] });
        }
    }

    disconnect(): void {
        if (this.socket.active && this.socket.connected) {
            this.socket.disconnect();
        }
    }

    on<T>(event: string, action: (data?: T) => void): void {
        if (this.socket.active && this.socket.connected) {
            this.socket.on(event, action);
        }
    }

    emit<T>(event: string, data?: T, callback?: Function): void {
        if (this.socket && this.socket.connected) {
            this.socket.emit(event, ...[data, callback].filter((x) => x));
        }
    }
}
