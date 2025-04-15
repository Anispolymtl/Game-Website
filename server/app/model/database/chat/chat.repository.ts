import { MAX_MESSAGES } from '@app-server/constants/constants';
import { Injectable, Logger } from '@nestjs/common';

export interface ChatMessage {
    author: string;
    content: string;
    timestamp: string;
}

@Injectable()
export class ChatRepository {
    private gameRoomHistory = new Map<string, ChatMessage[]>();

    constructor(private readonly logger: Logger) {}

    addMessageToHistory(gameSessionId: string, message: ChatMessage): void {
        if (!this.gameRoomHistory.has(gameSessionId)) {
            this.gameRoomHistory.set(gameSessionId, []);
        }

        const history = this.gameRoomHistory.get(gameSessionId);
        if (history) {
            history.push(message);
            if (history.length > MAX_MESSAGES) {
                history.shift();
            }
            this.logger.log(`Message ajouté à l'historique de la salle ${gameSessionId}`);
        }
    }

    getMessageHistory(gameSessionId: string): ChatMessage[] {
        return this.gameRoomHistory.get(gameSessionId) || [];
    }

    deleteRoomHistory(gameSessionId: string): void {
        if (this.gameRoomHistory.has(gameSessionId)) {
            this.gameRoomHistory.delete(gameSessionId);
            this.logger.log(`Historique de la salle ${gameSessionId} supprimé`);
        }
    }

    ensureRoomExists(gameSessionId: string): void {
        if (!this.gameRoomHistory.has(gameSessionId)) {
            this.gameRoomHistory.set(gameSessionId, []);
            this.logger.log(`Nouvelle salle d'historique créée pour ${gameSessionId}`);
        }
    }
} 