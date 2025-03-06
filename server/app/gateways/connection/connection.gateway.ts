import { ConnectionService } from '@app-server/services/connection/connection/connection.service';
import { SocketEvent } from '@common/socket-events';
import { Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class ConnectionGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() private server: Server;
    private rooms: { [key: string]: string[] } = {};

    constructor(private readonly logger: Logger, private readonly connectionService: ConnectionService) {}

    @SubscribeMessage(SocketEvent.joinRoom)
    async joinRoom(socket: Socket, accessCode: string | null, callback: (response?: string) => void): Promise<void> {
        try {
            const code = await this.connectionService.joinRoom(socket, accessCode);
            socket.join(code);
            const playerList = this.connectionService.getPlayerList(code);
            this.server.to(code).emit('roomUpdated', { action: 'joined', playerId: socket.id, playerList });
            callback(code);
        } catch (error) {
            callback(error.message);
        }
    }

    @SubscribeMessage(SocketEvent.leaveRoom)
    leaveRoom(socket: Socket, accessCode: string, callback: (response?: string) => void): void {
        try {
            this.connectionService.leaveRoom(socket, accessCode);
            socket.leave(accessCode);
            this.server.to(accessCode).emit('roomUpdated', { action: 'left', playerId: socket.id });
            callback('Successfully left the room.');
        } catch (error) {
            callback(error.message);
        }
    }

    @SubscribeMessage(SocketEvent.avatarSelected)
    handleAvatarSelected(socket: Socket, avatar: string): void {
        this.connectionService.handleAvatarSelected(socket, avatar);
        const roomCode = this.connectionService.getRoomCode(socket);
        const playerList = this.connectionService.getPlayerList(roomCode);
        this.server.to(roomCode).emit('updatePlayerList', playerList);
    }

    handleConnection(socket: Socket): void {
        this.logger.log(`Socket joined: ${socket.id}`);
    }

    handleDisconnect(socket: Socket): void {
        this.logger.log(`Socket disconnected: ${socket.id}`);
        this.server.emit('roomUpdated', { action: 'left', playerId: socket.id });
    }

    // @SubscribeMessage('generateAccessCode')
    // handleGenerateAccessCode(socket: Socket, callback: (response: { accessCode: string }) => void): void {
    //     const accessCode = this.connectionService.generateAccessCode();
    //     callback({ accessCode });
    // }
}