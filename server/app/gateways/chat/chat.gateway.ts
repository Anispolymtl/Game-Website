import { ChatEvents } from '@common/socket-events';
import { Injectable, Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DELAY_BEFORE_EMITTING_TIME, MAX_MESSAGE_LENGTH, PRIVATE_ROOM_ID, WORD_MIN_LENGTH } from './chat.gateway.constants';

interface ChatMessage {
    author: string;
    content: string;
    timestamp: string;
}

@WebSocketGateway({ cors: true })
@Injectable()
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
    @WebSocketServer() private server: Server;

    private readonly room = PRIVATE_ROOM_ID;
    private gameRooms = new Map<string, Set<string>>(); // Map<gameSessionId, Set<socketId>>
    private gameRoomHistory = new Map<string, ChatMessage[]>(); // Map<gameSessionId, Message[]>

    constructor(private readonly logger: Logger) {}

    @SubscribeMessage(ChatEvents.Validate)
    validate(socket: Socket, word: string) {
        socket.emit(ChatEvents.WordValidated, word?.length > WORD_MIN_LENGTH);
    }

    @SubscribeMessage(ChatEvents.ValidateACK)
    validateWithAck(_: Socket, word: string) {
        return { isValid: word?.length > WORD_MIN_LENGTH };
    }

    @SubscribeMessage(ChatEvents.BroadcastAll)
    broadcastAll(socket: Socket, message: string) {
        this.server.emit(ChatEvents.MassMessage, `${socket.id} : ${message}`);
    }

    @SubscribeMessage(ChatEvents.JoinRoom)
    joinRoom(socket: Socket) {
        socket.join(this.room);
    }

    @SubscribeMessage(ChatEvents.RoomMessage)
    roomMessage(socket: Socket, message: string) {
        if (socket.rooms.has(this.room)) {
            this.server.to(this.room).emit(ChatEvents.RoomMessage, `${socket.id} : ${message}`);
        }
    }

    @SubscribeMessage(ChatEvents.JoinGameRoom)
    joinGameRoom(socket: Socket, { gameSessionId, playerName, requestHistoryOnly = false }: { gameSessionId: string; playerName: string; requestHistoryOnly?: boolean }) {
        // S'il s'agit juste d'une demande d'historique, on n'effectue pas toutes les opérations
        if (requestHistoryOnly) {
            this.logger.log(`Demande d'historique par ${playerName} (${socket.id}) pour la salle ${gameSessionId}`);

            // Vérifier que la salle existe
            if (!this.gameRooms.has(gameSessionId)) {
                this.logger.warn(`Demande d'historique pour une salle inexistante: ${gameSessionId}`);
                return;
            }

            // Envoyer l'historique uniquement
            const history = this.gameRoomHistory.get(gameSessionId) || [];
            if (history.length > 0) {
                this.logger.log(`Envoi de l'historique (${history.length} messages) à ${playerName} (${socket.id}) (demande spéciale)`);
                socket.emit(ChatEvents.NewMessage, history);
            }

            return;
        }

        // Traitement normal pour une nouvelle connexion
        // Vérifier si le joueur est déjà dans une salle gérée par ConnectionGateway
        const existingRoomId = socket.data.roomId;

        if (existingRoomId && existingRoomId !== gameSessionId) {
            this.logger.warn(`Le joueur ${playerName} (${socket.id}) essaie de rejoindre la salle ${gameSessionId} mais est déjà dans la salle ${existingRoomId}`);
            // Dans ce cas, utiliser la salle existante
            gameSessionId = existingRoomId;
        }

        // Si on n'a pas de salle, utiliser celle fournie
        socket.data.gameSessionId = gameSessionId;
        socket.data.playerName = playerName;

        // IMPORTANT : Faire explicitement rejoindre le socket à la salle pour recevoir les broadcasts
        socket.join(gameSessionId);
        this.logger.log(`Socket ${socket.id} a rejoint la salle socket.io ${gameSessionId}`);

        // Initialiser la salle si elle n'existe pas
        if (!this.gameRooms.has(gameSessionId)) {
            this.gameRooms.set(gameSessionId, new Set<string>());
            this.gameRoomHistory.set(gameSessionId, []);
            this.logger.log(`Création d'une nouvelle salle de chat pour ${gameSessionId}`);
        }

        // Ajouter le socket à la salle
        this.gameRooms.get(gameSessionId)?.add(socket.id);

        // Envoyer l'historique des messages au nouveau joueur
        const history = this.gameRoomHistory.get(gameSessionId) || [];
        if (history.length > 0) {
            this.logger.log(`Envoi de l'historique (${history.length} messages) à ${playerName} (${socket.id})`);
            socket.emit(ChatEvents.NewMessage, history);
        }

        this.logger.log(`Joueur ${playerName} (${socket.id}) a rejoint la salle de chat ${gameSessionId}`);

        // Log pour debug - liste des salles
        this.logger.log(`Salles de chat actives: ${Array.from(this.gameRooms.keys()).join(', ')}`);
        this.logger.log(`Membres de la salle de chat ${gameSessionId}: ${Array.from(this.gameRooms.get(gameSessionId) || []).join(', ')}`);
    }

    @SubscribeMessage(ChatEvents.LeaveGameRoom)
    leaveGameRoom(socket: Socket) {
        // Utiliser roomId du ConnectionGateway et fallback sur gameSessionId
        const gameSessionId = socket.data.roomId || socket.data.gameSessionId;

        if (gameSessionId) {
            // IMPORTANT: Faire quitter la salle Socket.IO
            socket.leave(gameSessionId);
            this.logger.log(`Socket ${socket.id} a quitté la salle socket.io ${gameSessionId}`);

            // Nous retirons aussi le socket de notre structure interne
            this.gameRooms.get(gameSessionId)?.delete(socket.id);
            this.logger.log(`Joueur ${socket.data.playerName || socket.id} retiré de la salle de chat ${gameSessionId}`);

            // Si c'était le dernier joueur dans cette salle de chat, nettoyer les ressources
            if (this.gameRooms.get(gameSessionId)?.size === 0) {
                this.gameRooms.delete(gameSessionId);
                this.gameRoomHistory.delete(gameSessionId);
                this.logger.log(`Salle de chat ${gameSessionId} nettoyée (plus de joueurs)`);
            }
        }
    }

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

    @SubscribeMessage(ChatEvents.ChatMessage)
    handleChatMessage(socket: Socket, messageData: string | { content: string; author: string }) {
        // Utiliser roomId du ConnectionGateway et fallback sur gameSessionId
        const gameSessionId = socket.data.roomId || socket.data.gameSessionId;

        if (!gameSessionId) {
            this.logger.warn(`Message reçu de ${socket.id} sans ID de salle valide`);
            return;
        }

        // S'assurer que la salle de chat existe
        this.ensureChatRoomExists(gameSessionId, socket.id);

        // Extraire et valider le contenu du message
        const parsedMessage = this.parseMessageContent(socket, messageData);
        if (!parsedMessage) return;

        let { content, authorName } = parsedMessage;

        // Vérifier si le message est vide ou trop long
        if (!content || typeof content !== 'string') {
            this.logger.warn(`Contenu de message invalide reçu de ${socket.id}`);
            return;
        }

        content = content.slice(0, MAX_MESSAGE_LENGTH).trim();
        if (content.length === 0) {
            this.logger.warn(`Message vide reçu de ${socket.id}`);
            return;
        }

        // Créer le message
        const message: ChatMessage = {
            author: authorName || socket.data.playerName || socket.id,
            content,
            timestamp: this.getCurrentFormattedTime(),
        };

        // Ajouter au historique et diffuser
        this.addMessageToHistory(gameSessionId, message);
        this.broadcastMessage(gameSessionId, message);
    }

    private ensureChatRoomExists(gameSessionId: string, socketId: string): void {
        if (!this.gameRooms.has(gameSessionId)) {
            this.gameRooms.set(gameSessionId, new Set<string>());
            this.gameRoomHistory.set(gameSessionId, []);
            this.gameRooms.get(gameSessionId)?.add(socketId);
            this.logger.log(`Création automatique d'une salle de chat pour ${gameSessionId}`);
        }
    }

    private getCurrentFormattedTime(): string {
        return new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    private addMessageToHistory(gameSessionId: string, message: ChatMessage): void {
        const history = this.gameRoomHistory.get(gameSessionId);
        if (history) {
            history.push(message);
            const maxMessages = 100; // Constante pour éviter un nombre magique
            if (history.length > maxMessages) {
                history.shift();
            }
        }
    }

    private broadcastMessage(gameSessionId: string, message: ChatMessage): void {
        const roomSize = this.gameRooms.get(gameSessionId)?.size || 0;

        // Vérifier les sockets connectés à cette salle
        const connectedSockets = this.server.in(gameSessionId).allSockets();
        connectedSockets.then((sockets) => {
            const socketCount = sockets.size;
            this.logger.log(`Il y a ${socketCount} sockets dans la salle socket.io ${gameSessionId}`);
            if (socketCount === 0) {
                this.logger.warn(`Aucun socket dans la salle socket.io ${gameSessionId} - le message ne sera reçu par personne!`);
            }
        });

        this.logger.log(`Diffusion du message à la salle ${gameSessionId} (${roomSize} joueurs): ${JSON.stringify(message)}`);

        // Diffuser à tous les joueurs dans cette salle
        this.server.to(gameSessionId).emit(ChatEvents.NewMessage, [message]);
    }

    afterInit() {
        setInterval(() => {
            this.emitTime();
        }, DELAY_BEFORE_EMITTING_TIME);
    }

    handleConnection(socket: Socket) {
        this.logger.log(`Connexion par l'utilisateur avec id : ${socket.id}`);
        // message initial
        socket.emit(ChatEvents.Hello, 'Hello World!');
    }

    handleDisconnect(socket: Socket) {
        this.logger.log(`Déconnexion par l'utilisateur avec id : ${socket.id}`);

        // Utiliser roomId du ConnectionGateway et fallback sur gameSessionId
        const gameSessionId = socket.data.roomId || socket.data.gameSessionId;

        if (gameSessionId) {
            // Vérifier si le socket est toujours dans la salle
            const inRoom = Array.from(socket.rooms || []).includes(gameSessionId);
            if (inRoom) {
                this.logger.log(`Socket ${socket.id} est toujours dans la salle socket.io ${gameSessionId} - nettoyage`);
                socket.leave(gameSessionId);
            }

            // Retirer le socket de notre structure interne
            this.gameRooms.get(gameSessionId)?.delete(socket.id);
            this.logger.log(`Joueur ${socket.data.playerName || socket.id} retiré de la salle de chat ${gameSessionId}`);

            // Si c'était le dernier joueur dans cette salle de chat, nettoyer les ressources
            if (this.gameRooms.get(gameSessionId)?.size === 0) {
                this.gameRooms.delete(gameSessionId);
                this.gameRoomHistory.delete(gameSessionId);
                this.logger.log(`Salle de chat ${gameSessionId} nettoyée (plus de joueurs)`);
            }
        }
    }

    private emitTime() {
        this.server.emit(ChatEvents.Clock, new Date().toLocaleTimeString());
    }
}
