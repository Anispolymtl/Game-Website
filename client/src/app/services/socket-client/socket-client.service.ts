import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { SERVER_TIMEOUT_DELAY, SERVER_URL } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { io, ManagerOptions, Socket, SocketOptions } from 'socket.io-client';

// useful for testing
export interface SocketFactory {
    createSocket(url: string, options: Partial<ManagerOptions & SocketOptions>): Socket;
}
export const SOCKET_FACTORY = new InjectionToken<SocketFactory>('SOCKET_FACTORY');

@Injectable({
    providedIn: 'root',
})
export class DefaultSocketFactory implements SocketFactory {
    createSocket(url: string, options: Partial<ManagerOptions & SocketOptions>): Socket {
        return io(url, options);
    }
}

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    private socket: Socket;
    private socketFactory: SocketFactory;

    constructor(@Optional() @Inject(SOCKET_FACTORY) socketFactory?: SocketFactory) {
        this.socketFactory = socketFactory || new DefaultSocketFactory();
        this.connect();
    }

    get getClientId(): string {
        return this.socket.id as string;
    }

    async joinRoom(accessCode: string | null): Promise<JoinRoomResponse> {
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
            this.socket = this.socketFactory.createSocket(SERVER_URL, {
                transports: ['websocket'],
                upgrade: false,
                reconnection: true,
                forceNew: false,
            });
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
