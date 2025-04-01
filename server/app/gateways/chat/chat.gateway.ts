import { ChatEvents } from '@common/socket-events';
import { Injectable, Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DELAY_BEFORE_EMITTING_TIME, PRIVATE_ROOM_ID } from './chat.gateway.constants';
import { ChatMessage } from './chat.repository';
import { ChatService } from './chat.service';

@WebSocketGateway({ cors: true })
@Injectable()
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
    @WebSocketServer() private server: Server;
    private readonly room = PRIVATE_ROOM_ID;

    constructor(
        private readonly logger: Logger,
        private readonly chatService: ChatService
    ) {}

    @SubscribeMessage(ChatEvents.BroadcastAll)
    broadcastAll(socket: Socket, message: string): void {
        this.server.emit(ChatEvents.MassMessage, `${socket.id} : ${message}`);
    }

    @SubscribeMessage(ChatEvents.ChatMessage)
    handleChatMessage(socket: Socket, messageData: string | { content: string; author: string }): void {
        const gameSessionId = socket.data.roomId || socket.data.gameSessionId;

        if (!gameSessionId) {
            this.logger.warn(`Message reçu de ${socket.id} sans ID de salle valide`);
            return;
        }

        // Déléguer le traitement du message au service
        const message = this.chatService.processMessage(socket, messageData);

        if (message) {
            // Diffuser le message traité à tous les membres de la salle
            this.broadcastMessage(gameSessionId, message);
        }
    }

    @SubscribeMessage(ChatEvents.JoinGameRoom)
    joinGameRoom(socket: Socket, {
        playerName
    }: {
        playerName: string;
    }): void {
        // // S'il s'agit juste d'une demande d'historique, on n'effectue pas toutes les opérations
        // if (requestHistoryOnly) {
        //     this.logger.log(`Demande d'historique par ${playerName} (${socket.id}) pour la salle ${gameSessionId}`);

        //     // Vérifier que la salle existe
        //     if (!this.chatService.hasGameRoom(gameSessionId)) {
        //         this.logger.warn(`Demande d'historique pour une salle inexistante: ${gameSessionId}`);
        //         return;
        //     }

        //     // Envoyer l'historique uniquement
        //     const chatHistory = this.chatService.getGameRoomHistory(gameSessionId);
        //     if (chatHistory.length > 0) {
        //         this.logger.log(`Envoi de l'historique (${chatHistory.length} messages) à ${playerName} (${socket.id}) (demande spéciale)`);
        //         socket.emit(ChatEvents.NewMessage, chatHistory);
        //     }
        //     return;
        // }
        const existingRoomId = socket.data.roomId;
        const finalRoomId = existingRoomId;
        this.logger.log(`Socket ${socket.id} a rejoint la salle socket.io ${finalRoomId}`);
        this.chatService.joinGameRoom(socket, finalRoomId, playerName);
        const history = this.chatService.getGameRoomHistory(finalRoomId);
        if (history.length > 0) {
            this.logger.log(`Envoi de l'historique (${history.length} messages) à ${playerName} (${socket.id})`);
            socket.emit(ChatEvents.NewMessage, history);
        }
        this.logger.log(`Salles de chat actives: ${Array.from(this.chatService.hasGameRoom(finalRoomId) ? [finalRoomId] : []).join(', ')}`);
        this.logger.log(`Membres de la salle de chat ${finalRoomId}: ${this.chatService.getRoomSize(finalRoomId)}`);
    }
    
    @SubscribeMessage(ChatEvents.JoinRoom)
    joinRoom(socket: Socket): void {
        socket.join(this.room);
    }
    
    @SubscribeMessage(ChatEvents.LeaveGameRoom)
    leaveGameRoom(socket: Socket): void {
        const gameSessionId = socket.data.roomId || socket.data.gameSessionId;

        if (gameSessionId) {
            this.logger.log(`Socket ${socket.id} a quitté la salle socket.io ${gameSessionId}`);
            this.chatService.leaveGameRoom(socket, gameSessionId);
        }
    }

    @SubscribeMessage(ChatEvents.RoomMessage)
    roomMessage(socket: Socket, message: string): void {
        if (socket.rooms.has(this.room)) {
            this.server.to(this.room).emit(ChatEvents.RoomMessage, `${socket.id} : ${message}`);
        }
    }    
    afterInit(): void {
        setInterval(() => {
            this.emitTime();
        }, DELAY_BEFORE_EMITTING_TIME);
    }

    handleConnection(socket: Socket): void {
        this.logger.log(`Connexion par l'utilisateur avec id : ${socket.id}`);
        // message initial
        socket.emit(ChatEvents.Hello, 'Hello World!');
    }

    handleDisconnect(socket: Socket): void {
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

            // Déléguer au service la logique de départ d'une salle
            this.chatService.leaveGameRoom(socket, gameSessionId);
        }
    }
    private broadcastMessage(gameSessionId: string, message: ChatMessage): void {
        const roomSize = this.chatService.getRoomSize(gameSessionId);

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

    private emitTime(): void {
        this.server.emit(ChatEvents.Clock, new Date().toLocaleTimeString());
    }
}
