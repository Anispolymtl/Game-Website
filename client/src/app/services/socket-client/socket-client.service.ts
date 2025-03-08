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

    constructor() {
        this.connect();
    }

    get getClientId(): string {
        return this.socket.id as string;
    }

    async joinRoom(accessCode: string | null): Promise<JoinRoomResponse> {
        console.log('Emitting joinRoom event with accessCode:', accessCode);

        return new Promise<JoinRoomResponse>((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Server connection timeout - no response received'));
            }, 5000);

            try {
                this.socket.emit(SocketEvent.joinRoom, accessCode, (response: JoinRoomResponse) => {
                    clearTimeout(timeout);
                    //console.log('Callback function', response);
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
        })
    }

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
        if (this.socket) {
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

    off<T>(event: string, action: (data?: T) => void): void {
        if (this.socket) {
            this.socket.off(event, action);
        }
    }
}