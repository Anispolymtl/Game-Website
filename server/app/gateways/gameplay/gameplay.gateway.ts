import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { Coords, Player, PlayerMoves } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'http';
import { Socket } from 'socket.io';

@WebSocketGateway()
export class GameplayGateway {
    @WebSocketServer() private server: Server;

    constructor(private readonly gameplayService: GameplayService) {}

    @SubscribeMessage('set-player')
    setPlayer(socket: Socket, player: Player) {
        console.log('test');
        socket.join('0000');
        this.gameplayService.setPlayer();
        socket.data.player = player;
    }

    @SubscribeMessage(SocketEvent.movePlayer)
    movePlayer(socket: Socket, coords: Coords) {
        // this.gameplayService.validateMove(socket.data.player, coords,);
        socket.emit(SocketEvent.movePlayer, { id: '1', moves: [{ x: 4, y: 5 }, { x: 5, y: 5 }, { x: 6, y: 5 }, { x: 7, y: 5 }, { x: 8, y: 5 }, { x: 8, y: 6 }, { x: 8, y: 7 }, { x: 8, y: 8 }] } as PlayerMoves);
        // socket.join('0000');
        // this.gameplayService.setPlayer();
    }

    @SubscribeMessage(SocketEvent.obtainValidMoves)
    obtainValidMoves(socket: Socket, coords: Coords, callback: Function) {}
}
