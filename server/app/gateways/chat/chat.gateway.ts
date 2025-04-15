import { DELAY_BEFORE_EMITTING_TIME, PRIVATE_ROOM_ID } from '@app-server/constants/constants';
import { ChatService } from '@app-server/services/chat/chat.service';
import { ChatEvents } from '@common/socket-events';
import { Injectable, Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
@Injectable()
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
    @WebSocketServer() private server: Server;
    private readonly room: string;

    constructor(
        private readonly logger: Logger,
        private readonly chatService: ChatService
    ) {
        this.room = PRIVATE_ROOM_ID;
    }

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
        const message = this.chatService.processMessage(socket, messageData);

        if (message) {
            this.server.to(gameSessionId).emit(ChatEvents.NewMessage, message);
        }
    }

    @SubscribeMessage(ChatEvents.JoinGameRoom)
    joinGameRoom(socket: Socket,  playerName: string): void {
        const existingRoomId = socket.data.roomId;
        const finalRoomId = existingRoomId;
        this.chatService.joinGameRoom(socket, finalRoomId, playerName);
        const history = this.chatService.getGameRoomHistory(finalRoomId);
        if (history.length > 0) {
            socket.emit(ChatEvents.NewMessage, history);
        }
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
        socket.emit(ChatEvents.Hello, 'Hello World!');
    }

    handleDisconnect(socket: Socket): void {
        const gameSessionId = socket.data.roomId || socket.data.gameSessionId;

        if (gameSessionId) {
            const inRoom = Array.from(socket.rooms || []).includes(gameSessionId);
            if (inRoom) {
                this.logger.log(`Socket ${socket.id} est toujours dans la salle socket.io ${gameSessionId} - nettoyage`);
                socket.leave(gameSessionId);
            }
            this.chatService.leaveGameRoom(socket, gameSessionId);
        }
    }

    private emitTime(): void {
        this.server.emit(ChatEvents.Clock, new Date().toLocaleTimeString());
    }
}
