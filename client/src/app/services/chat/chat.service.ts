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

    // Variable pour conserver les informations sur la dernière salle
    private lastGameRoomId: string | null = null;
    private lastPlayerName: string | null = null;
    private hasRequestedHistorySinceLastTransition = false;

    constructor(private socketService: SocketClientService) {
        this.setupSocketListeners();

        // Détection de la page actuelle pour savoir si on est dans la page de jeu
        // Si oui, on restaure automatiquement la connexion chat
        this.checkAndRestoreChat();
    }

    /**
     * Vérifie si nous sommes dans la page de jeu et restaure la connexion chat si nécessaire
     */
    private checkAndRestoreChat(): void {
        // Si on a des informations de connexion précédentes et qu'on est sur la page de jeu
        const isGamePage = window.location.href.includes('game-page');
        if (isGamePage && this.lastGameRoomId && this.lastPlayerName && !this.hasRequestedHistorySinceLastTransition) {
            // On considère qu'on a effectué la requête d'historique pour cette transition
            this.hasRequestedHistorySinceLastTransition = true;

            // On réinitialise le gameRoomId et playerName
            this.gameRoomId = this.lastGameRoomId;
            this.playerName = this.lastPlayerName;

            // On demande l'historique
            this.requestChatHistory();
        }
    }

    get messages(): Observable<ChatMessage[]> {
        return this.messages$.asObservable();
    }

    joinGameRoom(gameRoomId: string, playerName: string): void {
        if (!gameRoomId || !playerName) return;

        // Conserver les informations pour pouvoir les restaurer plus tard
        this.lastGameRoomId = gameRoomId;
        this.lastPlayerName = playerName;
        this.hasRequestedHistorySinceLastTransition = false;

        // Si le joueur est déjà dans cette salle, ne rien faire
        if (this.gameRoomId === gameRoomId && this.playerName === playerName) {
            console.log(`Chat Service: Déjà connecté à la salle ${gameRoomId} en tant que ${playerName}`);
            return;
        }

        // Si le joueur est dans une autre salle, la quitter d'abord
        if (this.gameRoomId && this.gameRoomId !== gameRoomId) {
            this.leaveGameRoom(true); // On préserve les messages, mais on quitte la salle
        }

        this.gameRoomId = gameRoomId;
        this.playerName = playerName;

        console.log(`Chat Service: Joining game room ${gameRoomId} as ${playerName}`);
        console.log(`Chat Service: Emitting event 'joinGameRoom' (${ChatEvents.JoinGameRoom})`);
        this.socketService.emit(ChatEvents.JoinGameRoom, { gameSessionId: gameRoomId, playerName });
    }

    /**
     * Demande l'historique des messages au serveur. Utile lors de changements de pages
     * pour restaurer l'historique de chat qui pourrait avoir été perdu.
     */
    requestChatHistory(): void {
        if (!this.gameRoomId || !this.playerName) {
            console.error("Chat Service: Impossible de demander l'historique - aucune salle rejoint");
            return;
        }

        console.log(`Chat Service: Requesting chat history for room ${this.gameRoomId}`);

        // Utiliser le même événement que pour rejoindre, car le serveur envoie automatiquement l'historique
        this.socketService.emit(ChatEvents.JoinGameRoom, {
            gameSessionId: this.gameRoomId,
            playerName: this.playerName,
            requestHistoryOnly: true, // Indiquer au serveur qu'il s'agit juste d'une demande d'historique
        });
    }

    leaveGameRoom(shouldPreserveConnection: boolean = false): void {
        if (this.gameRoomId) {
            console.log(`Chat Service: Leaving game room ${this.gameRoomId}`);

            if (!shouldPreserveConnection) {
                // Envoyer l'événement de quitter la salle seulement si on ne préserve pas la connexion
                this.socketService.emit(ChatEvents.LeaveGameRoom);
            }

            // Toujours réinitialiser les propriétés locales si on ne préserve pas la connexion
            if (!shouldPreserveConnection) {
                this.gameRoomId = null;
                this.playerName = null;
                this.messages$.next([]);
            }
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
