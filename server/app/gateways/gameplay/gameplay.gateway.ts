import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Coords, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway()
export class GameplayGateway {
    @WebSocketServer() private server: Server;

    constructor(private readonly gameplayService: GameplayService, private readonly roomService: RoomStateService) {}

    // TEMP FOR TESTS
    @SubscribeMessage('set-player')
    setPlayer(socket: Socket, player: Player) {
        this.roomService.createRoom('67ce5c6fc16e69779823d0f9', '0000');
        this.roomService.joinRoom('0000', socket.id, player);
        socket.join('0000');
        socket.data.currentRoom = '0000';
        socket.data.player = player;
        // this.gameplayService.setPlayer(player, socket.id);
        // this.sendValidMoves(socket.id, socket.data.currentRoom);
    }

    @SubscribeMessage(SocketEvent.movePlayer)
    movePlayer(socket: Socket, coords: Coords) {
        const roomId = socket.data.currentRoom;
        const path = this.gameplayService.movePlayer(socket.id, socket.data.currentRoom, coords);
        const isValid = path.length !== 0;

        if (isValid) {
            const MOVE_INTERVAL_MS = 150;

            this.server.to(roomId).emit(SocketEvent.movePlayer, {
                avatar: this.roomService.getPlayer(socket.id, roomId).avatar,
                moves: path,
            });
            setTimeout(() => this.sendValidMoves(socket.id, roomId), path.length * MOVE_INTERVAL_MS);
        }

        return isValid;
    }

    @SubscribeMessage(SocketEvent.startGame)
    startGame(socket: Socket) {
        const roomId = socket.data.currentRoom;
        this.gameplayService.startGame(roomId);
    }

    sendValidMoves(socketId: string, roomId) {
        this.gameplayService.processValidMoves(socketId, this.roomService.getPlayerAttributes(socketId, roomId).movement, roomId);
        this.server.to(socketId).emit(SocketEvent.sendValidMoves, this.roomService.getRoomInfo(roomId).validMoves);
    }
}
