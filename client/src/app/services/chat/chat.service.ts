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

        // Si l'utilisateur quitte une salle pour en rejoindre une autre
        if (this.gameRoomId && this.gameRoomId !== gameRoomId) {
            this.leaveGameRoom(); // Quitter l'ancienne salle d'abord
        }

        this.gameRoomId = gameRoomId;
        this.playerName = playerName;

        console.log(`Chat Service: Joining game room ${gameRoomId} as ${playerName}`);
        console.log(`Chat Service: Emitting event 'joinGameRoom' (${ChatEvents.JoinGameRoom})`);
        this.socketService.emit(ChatEvents.JoinGameRoom, { gameSessionId: gameRoomId, playerName });
    }

    leaveGameRoom(): void {
        if (this.gameRoomId) {
            console.log(`Chat Service: Leaving game room ${this.gameRoomId}`);
            this.socketService.emit(ChatEvents.LeaveGameRoom);
            this.gameRoomId = null;
            this.playerName = null;
            this.messages$.next([]);
        }
    }

    sendMessage(content: string): void {
        if (!content) {
            console.warn("Chat Service: Tentative d'envoi d'un message vide");
            return;
        }

        if (!this.gameRoomId) {
            console.error("Chat Service: Impossible d'envoyer un message - aucune salle rejointe");
            return;
        }

        if (!this.playerName) {
            console.error("Chat Service: Impossible d'envoyer un message - aucun nom de joueur défini");
            return;
        }

        // Limiter la longueur du message
        const trimmedContent = content.slice(0, ChatService.maxMessageLength).trim();
        if (trimmedContent.length === 0) {
            console.warn('Chat Service: Message trop court après nettoyage');
            return;
        }

        const messageData = {
            content: trimmedContent,
            author: this.playerName,
        };

        console.log(`Chat Service: Sending message: ${trimmedContent} to room ${this.gameRoomId} as ${this.playerName}`);
        console.log(`Chat Service: Emitting event 'chatMessage' (${ChatEvents.ChatMessage})`, messageData);

        try {
            this.socketService.emit(ChatEvents.ChatMessage, messageData);
        } catch (error) {
            console.error("Chat Service: Erreur lors de l'envoi du message", error);
        }
    }

    clearMessages(): void {
        this.messages$.next([]);
    }

    private setupSocketListeners(): void {
        console.log('Setting up socket listeners for chat service');

        // D'abord, désabonner de tous les événements que nous écoutons
        // Note: il n'est pas nécessaire de fournir une fonction spécifique si on veut supprimer tous les listeners
        this.socketService.off(ChatEvents.NewMessage);
        this.socketService.off(ChatEvents.Hello);

        console.log(`Subscribing to event: newMessage (${ChatEvents.NewMessage})`);

        // Écouter l'événement pour recevoir des messages
        this.socketService.on<ChatMessage[]>(ChatEvents.NewMessage, (newMessages: ChatMessage[]) => {
            console.log('Received new messages:', newMessages);
            if (!newMessages || !Array.isArray(newMessages) || newMessages.length === 0) {
                console.error('Invalid messages received:', newMessages);
                return;
            }

            // Ajouter les nouveaux messages à la liste existante
            const currentMessages = this.messages$.value;
            console.log('Current messages:', currentMessages);
            console.log('Adding new messages:', [...currentMessages, ...newMessages]);

            // Mettre à jour la liste des messages
            this.messages$.next([...currentMessages, ...newMessages]);
        });

        // Écouter également 'hello' pour vérifier la connexion socket
        this.socketService.on<string>(ChatEvents.Hello, (message: string) => {
            console.log('Received hello message:', message);
        });

        // Vérifier si le socket est connecté
        console.log('SocketService isConnected status:', this.socketService['isConnected'] ? 'connected' : 'disconnected');
    }
}
