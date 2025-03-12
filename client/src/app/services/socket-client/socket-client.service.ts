import { Injectable } from '@angular/core';
import { SERVER_TIMEOUT_DELAY, SERVER_URL } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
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

    get getClientId(): string {
        return this.socket.id as string;
    }

    async joinRoom(accessCode: string | null): Promise<JoinRoomResponse> {
        // console.log('Emitting joinRoom event with accessCode:', accessCode);

        return new Promise<JoinRoomResponse>((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Server connection timeout - no response received'));
            }, SERVER_TIMEOUT_DELAY);

            try {
                this.socket.emit(SocketEvent.joinRoom, accessCode, (response: JoinRoomResponse) => {
                    clearTimeout(timeout);
                    if (response && response.success) {
                        resolve(response);
                    } else {
                        reject(new Error(response.error));
                    }
                });
            } catch (error) {
                clearTimeout(timeout);
                reject(new Error('Failed to connect to server'));
            }
        });
    }

    connect(): void {
        if (!this.isConnected()) {
            this.socket = io(SERVER_URL, { transports: ['websocket'], upgrade: false, reconnection: false, forceNew: false });
        }
    }

    disconnect(): void {
        if (this.isConnected()) {
            this.socket.disconnect();
        }
    }

    on<T>(event: string, action: (data?: T) => void): void {
        if (this.socket) {
            this.socket.on(event, action);
        }
    }

    off<T>(event: string, action: (data?: T) => void): void {
        if (this.socket) {
            this.socket.off(event, action);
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
