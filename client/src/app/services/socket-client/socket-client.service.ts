import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { SERVER_TIMEOUT_DELAY, SERVER_URL } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { io, Socket } from 'socket.io-client';

@Injectable({
    providedIn: 'root',
})
export class SocketClientService {
    private socket: Socket;
    private readonly isDevMode = process.env.NODE_ENV !== 'production';

    constructor(private router: Router) {
        this.connect();
        this.checkForRefresh();
    }

    get getClientId(): string {
        return this.socket.id as string;
    }

    setRefreshFlag(): void {
        sessionStorage.setItem('pageRefreshing', 'true');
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
                    } else if (response) {
                        resolve(response);
                    }
                });
            } catch (error) {
                clearTimeout(timeout);
                reject(new Error('Failed to connect to server'));
            }
        });
    }

    connect(): void {
        if (!this.socket) {
            this.socket = io(SERVER_URL, { transports: ['websocket'], upgrade: false, reconnection: true, forceNew: false });
        } else if (!this.isConnected()) {
            this.socket.connect();
        }
    }

    disconnect(): void {
        if (this.isConnected()) {
            this.socket.disconnect();
        }
    }

    on<T>(event: string, action: (data: T) => void): void {
        if (this.socket) {
            // Désactivation du lint pour les logs de débogage
            if (this.isDevMode) {
                // eslint-disable-next-line no-console
                console.log(`SocketClientService: Adding listener for event: ${event}`);
            }

            this.socket.on(event, (data: T) => {
                if (this.isDevMode) {
                    // eslint-disable-next-line no-console
                    console.log(`SocketClientService: Received event: ${event}`, data);
                }
                action(data);
            });
        }
    }

    off<T>(event: string, action?: (data: T) => void): void {
        if (this.socket) {
            if (this.isDevMode) {
                // eslint-disable-next-line no-console
                console.log(`SocketClientService: Removing listener for event: ${event}`);
            }
            if (action) {
                this.socket.off(event, action);
            } else {
                this.socket.off(event);
            }
        }
    }

    // Disabling as it is the same type used in the class notes
    // eslint-disable-next-line @typescript-eslint/ban-types
    emit<T>(event: string, data?: T, callback?: Function): void {
        if (this.isConnected()) {
            if (event === SocketEvent.leaveRoom) {
                // eslint-disable-next-line no-console
                console.warn(`[DEBUG] Émission de ${SocketEvent.leaveRoom} avec données:`, data);
                // Ajoutez une trace d'appel pour voir d'où vient l'appel
                // eslint-disable-next-line no-console
                console.trace("[DEBUG] Trace d'appel pour leaveRoom");
            }
            if (this.isDevMode) {
                // eslint-disable-next-line no-console
                console.log(`SocketClientService: Emitting event: ${event}`, data);
            }
            this.socket.emit(event, ...[data, callback].filter((x) => x));
        } else {
            // eslint-disable-next-line no-console
            console.error(`SocketClientService: Cannot emit event, socket not connected: ${event}`);
        }
    }

    private checkForRefresh() {
        if (sessionStorage.getItem('pageRefreshing') === 'true') {
            sessionStorage.removeItem('pageRefreshing');
            this.router.navigate(['/home']);
        }
    }

    private isConnected(): boolean {
        if (!this.socket) {
            return false;
        }
        return this.socket.connected;
    }
}
