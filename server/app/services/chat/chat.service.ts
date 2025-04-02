import { MAX_MESSAGE_LENGTH } from '@app-server/constants/chat.gateway.constants';
import { ChatMessage, ChatRepository } from '@app-server/model/database/chat/chat.repository';
import { Injectable, Logger } from '@nestjs/common';
import { Socket } from 'socket.io';

@Injectable()
export class ChatService {
    private gameRooms = new Map<string, Set<string>>();

    constructor(
        private readonly logger: Logger,
        private readonly chatRepository: ChatRepository
    ) {}

    joinGameRoom(socket: Socket, gameSessionId: string, playerName: string): void {
        this.ensureRoomExists(gameSessionId);
        this.gameRooms.get(gameSessionId)?.add(socket.id);
        socket.data.gameSessionId = gameSessionId;
        socket.data.playerName = playerName;

        this.logger.log(`Joueur ${playerName} (${socket.id}) a rejoint la salle de chat ${gameSessionId}`);
    }

    leaveGameRoom(socket: Socket, gameSessionId: string): void {
        this.gameRooms.get(gameSessionId)?.delete(socket.id);
        this.logger.log(`Joueur ${socket.data.playerName || socket.id} retiré de la salle de chat ${gameSessionId}`);
        this.cleanRoomIfEmpty(gameSessionId);
    }

    processMessage(socket: Socket, messageData: string | { content: string; author: string }): ChatMessage | null {
        const gameSessionId = socket.data.roomId || socket.data.gameSessionId;
        if (!gameSessionId) {
            this.logger.warn(`Message reçu de ${socket.id} sans ID de salle valide`);
            return null;
        }

        this.ensureRoomExists(gameSessionId);
        const parsedMessage = this.parseMessageContent(socket, messageData);
        if (!parsedMessage || !parsedMessage.content) return null;

        const message: ChatMessage = {
            author: parsedMessage.authorName || socket.data.playerName || socket.id,
            content: parsedMessage.content.slice(0, MAX_MESSAGE_LENGTH).trim(),
            timestamp: this.getCurrentFormattedTime(),
        };

        if (message.content.length === 0) return null;

        this.chatRepository.addMessageToHistory(gameSessionId, message);
        return message;
    }

    ensureRoomExists(gameSessionId: string, socketId?: string): void {
        if (!this.gameRooms.has(gameSessionId)) {
            this.gameRooms.set(gameSessionId, new Set<string>());
            if (socketId) {
                this.gameRooms.get(gameSessionId)?.add(socketId);
            }
            this.chatRepository.ensureRoomExists(gameSessionId);
            this.logger.log(`Création automatique d'une salle de chat pour ${gameSessionId}`);
        }
    }

    cleanRoomIfEmpty(gameSessionId: string): void {
        if (this.gameRooms.get(gameSessionId)?.size === 0) {
            this.gameRooms.delete(gameSessionId);
            this.chatRepository.deleteRoomHistory(gameSessionId);
            this.logger.log(`Salle de chat ${gameSessionId} nettoyée (plus de joueurs)`);
        }
    }

    getGameRoomHistory(gameSessionId: string): ChatMessage[] {
        return this.chatRepository.getMessageHistory(gameSessionId);
    }

    hasGameRoom(gameSessionId: string): boolean {
        return this.gameRooms.has(gameSessionId);
    }

    getRoomSize(gameSessionId: string): number {
        return this.gameRooms.get(gameSessionId)?.size || 0;
    }

    private parseMessageContent(
        socket: Socket,
        messageData: string | { content: string; author: string }
    ): { content: string; authorName?: string } | null {
        if (typeof messageData === 'string') {
            const content = messageData;
            this.logger.log(`Message reçu (format chaîne) de ${socket.data.playerName || socket.id}: ${content}`);
            return { content };
        }

        if (messageData && typeof messageData === 'object' && 'content' in messageData) {
            const content = messageData.content;
            const authorName = messageData.author;
            const sender = authorName || socket.data.playerName || socket.id;
            this.logger.log(`Message reçu (format objet) de ${sender}: ${content}`);
            return { content, authorName };
        }
        this.logger.warn(`Format de message invalide reçu de ${socket.id}`);
        return null;
    }

    private getCurrentFormattedTime(): string {
        return new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }
} 