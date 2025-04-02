import { Injectable, Logger } from '@nestjs/common';

export interface ChatMessage {
    author: string;
    content: string;
    timestamp: string;
}

@Injectable()
export class ChatRepository {
    private gameRoomHistory = new Map<string, ChatMessage[]>(); // Map<gameSessionId, Message[]>

    constructor(private readonly logger: Logger) {}

    /**
     * Ajoute un message à l'historique d'une salle
     */
    addMessageToHistory(gameSessionId: string, message: ChatMessage): void {
        if (!this.gameRoomHistory.has(gameSessionId)) {
            this.gameRoomHistory.set(gameSessionId, []);
        }

        const history = this.gameRoomHistory.get(gameSessionId);
        if (history) {
            history.push(message);
            const maxMessages = 100; // Constante pour éviter un nombre magique
            if (history.length > maxMessages) {
                history.shift();
            }
            this.logger.log(`Message ajouté à l'historique de la salle ${gameSessionId}`);
        }
    }

    /**
     * Récupère l'historique des messages d'une salle
     */
    getMessageHistory(gameSessionId: string): ChatMessage[] {
        return this.gameRoomHistory.get(gameSessionId) || [];
    }

    /**
     * Supprime l'historique d'une salle
     */
    deleteRoomHistory(gameSessionId: string): void {
        if (this.gameRoomHistory.has(gameSessionId)) {
            this.gameRoomHistory.delete(gameSessionId);
            this.logger.log(`Historique de la salle ${gameSessionId} supprimé`);
        }
    }

    /**
     * Vérifie si une salle existe dans l'historique
     */
    hasRoom(gameSessionId: string): boolean {
        return this.gameRoomHistory.has(gameSessionId);
    }

    /**
     * Crée une nouvelle salle d'historique si nécessaire
     */
    ensureRoomExists(gameSessionId: string): void {
        if (!this.gameRoomHistory.has(gameSessionId)) {
            this.gameRoomHistory.set(gameSessionId, []);
            this.logger.log(`Nouvelle salle d'historique créée pour ${gameSessionId}`);
        }
    }
} 