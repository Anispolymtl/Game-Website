import { Injectable } from '@angular/core';
import { SERVER_URL } from '@common/constants';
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
    this.socket.emit('joinRoom', { accessCode });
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

  // private onRoomUpdate(callback: (data: any) => void): void {
  //   this.on('roomUpdated', callback);
  // }

  private isConnected(): boolean {
    return this.socket && this.socket.connected;
  }
}