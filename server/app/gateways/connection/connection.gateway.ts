import { ConnectionService } from '@app-server/services/connection/connection/connection.service';
import { SocketEvent } from '@common/socket-events';
import { Logger } from '@nestjs/common';
import { OnGatewayConnection, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'http';
import { Socket } from 'socket.io';

@WebSocketGateway()
export class ConnectionGateway implements OnGatewayConnection {
    @WebSocketServer() private server: Server;

    constructor(private readonly logger: Logger, private readonly ConnectionService: ConnectionService) {}

    @SubscribeMessage(SocketEvent.joinRoom)
    joinRoom(socket: Socket, accessCode: string) {
        socket.join(accessCode);

    }

    handleConnection(socket: Socket) {
        this.logger.log(`Socket joined: ${socket.id}`);
    }
}
