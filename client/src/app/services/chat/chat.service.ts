import { Injectable } from '@angular/core';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ChatEvents } from '@common/socket-events';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ChatService {
    private static readonly maxMessageLength = 200;
    private messages$ = new BehaviorSubject<ChatMessage[]>([]);
    private gameRoomId: string | null = null;
    private playerName: string | null = null;

    constructor(private socketService: SocketClientService) {
        this.setupSocketListeners();
    }

    get messages(): Observable<ChatMessage[]> {
        return this.messages$.asObservable();
    }

    joinGameRoom(gameRoomId: string, playerName: string): void {
        if (!gameRoomId || !playerName) return;

        if (this.gameRoomId && this.gameRoomId !== gameRoomId) {
            this.leaveGameRoom();
        }

        this.gameRoomId = gameRoomId;
        this.playerName = playerName;
        this.socketService.emit(ChatEvents.JoinGameRoom, { gameSessionId: gameRoomId, playerName });
    }

    leaveGameRoom(): void {
        if (this.gameRoomId) {
            this.socketService.emit(ChatEvents.LeaveGameRoom);
            this.gameRoomId = null;
            this.playerName = null;
            this.messages$.next([]);
        }
    }

    sendMessage(content: string): void {
        if (!content?.trim() || !this.gameRoomId || !this.playerName) return;

        const trimmedContent = content.slice(0, ChatService.maxMessageLength).trim();
        if (!trimmedContent) return;

        this.socketService.emit(ChatEvents.ChatMessage, {
            content: trimmedContent,
            author: this.playerName,
        });
    }

    clearMessages(): void {
        this.messages$.next([]);
    }

    private setupSocketListeners(): void {
        this.socketService.off(ChatEvents.NewMessage, this.newMessageListener);
        this.socketService.on(ChatEvents.NewMessage, this.newMessageListener);
    }

    private newMessageListener = (newMessages: ChatMessage[]) => {
        if (!Array.isArray(newMessages) || newMessages.length === 0) return;

        const currentMessages = this.messages$.value;
        this.messages$.next([...currentMessages, ...newMessages]);
    };

}
