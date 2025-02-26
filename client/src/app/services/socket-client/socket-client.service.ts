import { Injectable } from '@angular/core';
import { SERVER_URL } from '@common/constants';
import { SocketEvent } from '@common/socket-events';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root'
})
export class SocketClientService {
    private socket: Socket;

    constructor() {
        this.connect();
    }

    connect(): void {
        this.socket = io(SERVER_URL, { transports: ['websocket'] });
    }

    joinRoom(accessCode: string | null): void {
        this.emit(SocketEvent.joinRoom, accessCode, (id: string | null) => {
            console.log(id);
        });
    }

    disconnect(): void {
        this.socket.disconnect();
    }

    on<T>(event: string, action: (data?: T) => void): void {
        this.socket.on(event, action);
    }

    emit<T>(event: string, data?: T, callback?: Function): void {
        this.socket.emit(event, ...([data, callback].filter(x => x)));
    }
}
