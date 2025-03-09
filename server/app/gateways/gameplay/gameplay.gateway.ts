import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { Coords, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway()
export class GameplayGateway {
    @WebSocketServer() private server: Server;

    constructor(private readonly gameplayService: GameplayService) {}

    @SubscribeMessage('set-player')
    setPlayer(socket: Socket, player: Player) {
        console.log('set player');
        socket.join('0000');
        this.gameplayService.setPlayer(player, socket.id);
        this.sendValidMoves(socket.id, '0000');
    }

    @SubscribeMessage(SocketEvent.movePlayer)
    movePlayer(socket: Socket, coords: Coords) {

    }

    sendValidMoves(socketId: string, roomId) {
        this.gameplayService.processValidMoves(socketId, 3, roomId);
        this.server.to(socketId).emit(SocketEvent.sendValidMoves, this.gameplayService.roomInfos[roomId].validMoves);
    }
}
