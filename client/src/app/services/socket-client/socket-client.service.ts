import { Injectable } from '@angular/core';
import { SERVER_URL } from '@common/constants';
import { SocketEvent } from '@common/socket-events';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    private socket: Socket;

    constructor() {
        this.connect();
    }

    joinRoom(accessCode: string | null): void {
        this.emit(SocketEvent.joinRoom, accessCode);
    }

    connect(): void {
        if (!this.isConnected()) {
            this.socket = io(SERVER_URL, { transports: ['websocket'] });
        }
    }

    disconnect(): void {
        if (this.isConnected()) {
            this.socket.disconnect();
        }
    }

    on<T>(event: string, action: (data: T) => void): void {
        if (this.socket) {
            this.socket.on(event, action);
        }
    }

    // Disabling as it is the same type used in the class notes
    // eslint-disable-next-line @typescript-eslint/ban-types
    emit<T>(event: string, data?: T, callback?: Function): void {
        if (this.isConnected()) {
            this.socket.emit(event, ...[data, callback].filter((x) => x));
        }
    }

    private isConnected(): boolean {
        return this.socket && this.socket.connected;
    }
}
