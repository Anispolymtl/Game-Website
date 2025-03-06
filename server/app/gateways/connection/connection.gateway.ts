import { ConnectionService } from '@app-server/services/connection/connection/connection.service';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer, ConnectedSocket, MessageBody} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class ConnectionGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() private server: Server;
    private rooms: { [key: string]: string[] } = {};

    constructor(private readonly logger: Logger, private readonly connectionService: ConnectionService) {}

    @SubscribeMessage(SocketEvent.joinRoom)
    async joinRoom(@ConnectedSocket() socket: Socket, @MessageBody() accessCode: string | null, callback: (response: any) => void): Promise<JoinRoomResponse> {
        try {
            console.log('Received joinRoom event with parameters:');
            console.log('  - accessCode:', accessCode);
            console.log('  - callback type:', typeof callback);

            const roomCode = await this.connectionService.joinRoom(socket, accessCode);

            socket.join(roomCode);
            const playerList = this.connectionService.getPlayerList(roomCode);

            this.server.to(roomCode).emit('roomUpdated', { action: 'joined', playerId: socket.id, playerList });

            return { success: true, roomCode: roomCode, error: '' };
        } catch (error) {
            return ({ success: false, roomCode: '', error: error.message });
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

    handleConnection(client: Socket): void {
        this.logger.log(`Client joined: ${client.id}`);
    }

    handleDisconnect(client: Socket): void {
        this.logger.log(`Client disconnected: ${client.id}`);
        this.server.emit('roomUpdated', { action: 'left', playerId: client.id });
    }

    // @SubscribeMessage('generateAccessCode')
    // handleGenerateAccessCode(socket: Socket, callback: (response: { accessCode: string }) => void): void {
    //     const accessCode = this.connectionService.generateAccessCode();
    //     callback({ accessCode });
    // }
}