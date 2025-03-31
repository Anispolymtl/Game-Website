import { Injectable, Logger } from '@nestjs/common';
import { Socket } from 'socket.io';
import { MAX_MESSAGE_LENGTH, WORD_MIN_LENGTH } from './chat.gateway.constants';
import { ChatMessage, ChatRepository } from './chat.repository';

@Injectable()
export class ChatService {
    private gameRooms = new Map<string, Set<string>>(); // Map<gameSessionId, Set<socketId>>

    constructor(
        private readonly logger: Logger,
        private readonly chatRepository: ChatRepository
    ) {}

    /**
     * Valide si un mot respecte la longueur minimale requise
     */
    validateWord(word: string): boolean {
        return word?.length > WORD_MIN_LENGTH;
    }

    /**
     * Rejoint une salle de jeu
     */
    joinGameRoom(socket: Socket, gameSessionId: string, playerName: string): void {
        // Ajouter le socket à la salle
        this.ensureRoomExists(gameSessionId, socket.id);
        this.gameRooms.get(gameSessionId)?.add(socket.id);

        // Mettre à jour les données du socket
        socket.data.gameSessionId = gameSessionId;
        socket.data.playerName = playerName;

        this.logger.log(`Joueur ${playerName} (${socket.id}) a rejoint la salle de chat ${gameSessionId}`);
    }

    /**
     * Quitte une salle de jeu
     */
    leaveGameRoom(socket: Socket, gameSessionId: string): void {
        // Retirer le socket de notre structure interne
        this.gameRooms.get(gameSessionId)?.delete(socket.id);
        this.logger.log(`Joueur ${socket.data.playerName || socket.id} retiré de la salle de chat ${gameSessionId}`);

        // Si c'était le dernier joueur dans cette salle de chat, nettoyer les ressources
        this.cleanRoomIfEmpty(gameSessionId);
    }

    /**
     * Traite un message de chat
     */
    processMessage(socket: Socket, messageData: string | { content: string; author: string }): ChatMessage | null {
        const gameSessionId = socket.data.roomId || socket.data.gameSessionId;

        if (!gameSessionId) {
            this.logger.warn(`Message reçu de ${socket.id} sans ID de salle valide`);
            return null;
        }

        // S'assurer que la salle de chat existe
        this.ensureRoomExists(gameSessionId, socket.id);

        // Extraire et valider le contenu du message
        const parsedMessage = this.parseMessageContent(socket, messageData);
        if (!parsedMessage) return null;

        const { content, authorName } = parsedMessage;

        // Vérifier si le message est vide ou trop long
        if (!content || typeof content !== 'string') {
            this.logger.warn(`Contenu de message invalide reçu de ${socket.id}`);
            return null;
        }

        const trimmedContent = content.slice(0, MAX_MESSAGE_LENGTH).trim();
        if (trimmedContent.length === 0) {
            this.logger.warn(`Message vide reçu de ${socket.id}`);
            return null;
        }

        // Créer le message
        const message: ChatMessage = {
            author: authorName || socket.data.playerName || socket.id,
            content: trimmedContent,
            timestamp: this.getCurrentFormattedTime(),
        };

        // Ajouter au historique
        this.chatRepository.addMessageToHistory(gameSessionId, message);

        return message;
    }

    /**
     * Vérifie si une salle existe et la crée si nécessaire
     */
    ensureRoomExists(gameSessionId: string, socketId: string): void {
        if (!this.gameRooms.has(gameSessionId)) {
            this.gameRooms.set(gameSessionId, new Set<string>());
            this.chatRepository.ensureRoomExists(gameSessionId);
            this.logger.log(`Création automatique d'une salle de chat pour ${gameSessionId}`);
        }
    }

    /**
     * Nettoie une salle si elle est vide
     */
    cleanRoomIfEmpty(gameSessionId: string): void {
        if (this.gameRooms.get(gameSessionId)?.size === 0) {
            this.gameRooms.delete(gameSessionId);
            this.chatRepository.deleteRoomHistory(gameSessionId);
            this.logger.log(`Salle de chat ${gameSessionId} nettoyée (plus de joueurs)`);
        }
    }

    /**
     * Analyse le contenu d'un message selon son format
     */
    private parseMessageContent(
        socket: Socket,
        messageData: string | { content: string; author: string }
    ): { content: string; authorName?: string } | null {
        // Extraire le contenu du message selon le format reçu
        if (typeof messageData === 'string') {
            // Ancien format : chaîne simple
            const content = messageData;
            this.logger.log(`Message reçu (format chaîne) de ${socket.data.playerName || socket.id}: ${content}`);
            return { content };
        }

        if (messageData && typeof messageData === 'object' && 'content' in messageData) {
            // Nouveau format : objet { content, author }
            const content = messageData.content;
            const authorName = messageData.author;
            const sender = authorName || socket.data.playerName || socket.id;
            this.logger.log(`Message reçu (format objet) de ${sender}: ${content}`);
            return { content, authorName };
        }

        this.logger.warn(`Format de message invalide reçu de ${socket.id}`);
        return null;
    }

    /**
     * Obtient l'historique des messages d'une salle
     */
    getGameRoomHistory(gameSessionId: string): ChatMessage[] {
        return this.chatRepository.getMessageHistory(gameSessionId);
    }

    /**
     * Obtient l'heure actuelle formatée
     */
    private getCurrentFormattedTime(): string {
        return new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    /**
     * Vérifie si une salle de jeu existe
     */
    hasGameRoom(gameSessionId: string): boolean {
        return this.gameRooms.has(gameSessionId);
    }

    /**
     * Obtient le nombre de joueurs dans une salle
     */
    getRoomSize(gameSessionId: string): number {
        return this.gameRooms.get(gameSessionId)?.size || 0;
    }
} 