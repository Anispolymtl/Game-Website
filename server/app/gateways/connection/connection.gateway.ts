import { Logger } from '@nestjs/common';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'http';
import { Socket } from 'socket.io';

@WebSocketGateway()
export class ConnexionGateway implements OnGatewayConnection {
    @WebSocketServer() private server: Server;

    constructor(private readonly logger: Logger) {}

    handleConnection(socket: Socket) {
        this.logger.log(`Socket joined: ${socket.id}`);
    }
}
