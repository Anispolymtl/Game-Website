import { inject, Injectable } from '@angular/core';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { MAX_MESSAGE_LENGTH } from '@common/constants';
import { ChatEvents } from '@common/socket-events';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ChatService {
    private _messages$ = new BehaviorSubject<ChatMessage[]>([]);
    private _gameRoomId: string | null = null;
    private _playerName: string | null = null;

    private readonly socketService: SocketClientService;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.setupSocketListeners();
    }

    get messages(): Observable<ChatMessage[]> {
        return this._messages$.asObservable();
    }

    joinGameRoom(gameRoomId: string, playerName: string): void {
        if (!gameRoomId || !playerName) return;

        if (this._gameRoomId && this._gameRoomId !== gameRoomId) {
            this.leaveGameRoom();
        }

        this._gameRoomId = gameRoomId;
        this._playerName = playerName;
        this.socketService.emit(ChatEvents.JoinGameRoom, { gameSessionId: gameRoomId, playerName });
    }

    leaveGameRoom(): void {
        if (this._gameRoomId) {
            this.socketService.emit(ChatEvents.LeaveGameRoom);
            this._gameRoomId = null;
            this._playerName = null;
            this._messages$.next([]);
        }
    }

    sendMessage(content: string): void {
        if (!content?.trim() || !this._gameRoomId || !this._playerName) return;

        const trimmedContent = content.slice(0, MAX_MESSAGE_LENGTH).trim();
        if (!trimmedContent) return;

        this.socketService.emit(ChatEvents.ChatMessage, {
            content: trimmedContent,
            author: this._playerName,
        });
    }

    private setupSocketListeners(): void {
        this.socketService.off(ChatEvents.NewMessage, this.newMessageListener);
        this.socketService.on(ChatEvents.NewMessage, this.newMessageListener);
    }

    private newMessageListener = (newMessages: ChatMessage[]) => {
        console.log("Receiving new messages");
        if (!Array.isArray(newMessages) || newMessages.length === 0) return;

        this._messages$.next([...this._messages$.value, ...newMessages]);
    };
}
