import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { Coords } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Socket } from 'socket.io';

@WebSocketGateway()
export class GameplayGateway {
    constructor(private readonly gameplayService: GameplayService) {}

    @SubscribeMessage(SocketEvent.movePlayer)
    movePlayer(socket: Socket, coords: Coords) {
        this.gameplayService.validateMove(socket.data.player, coords);
    }
}
