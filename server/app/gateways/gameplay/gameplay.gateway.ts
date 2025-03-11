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
    async setPlayer(socket: Socket, player: Player) {
        console.log('set-player 1');
        await this.roomService.createRoom('67d093b75645a057dae95957', '0000');
        this.roomService.joinRoom('0000', socket.id, player);
        socket.join('0000');
        socket.data.roomId = '0000';
        socket.data.player = player;
        console.log('set-player 2');
        // this.gameplayService.setPlayer(player, socket.id);
        // this.sendValidMoves(socket.id, socket.data.roomId);
    }

    @SubscribeMessage(SocketEvent.movePlayer)
    movePlayer(socket: Socket, coords: Coords) {
        const roomId = socket.data.roomId;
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
        console.log('start-game 1');
        const roomId = socket.data.roomId;
        const gameData = this.gameplayService.startGame(roomId);
        this.server.to(roomId).emit(SocketEvent.startGame, gameData);
        console.log('start-game 2');
    }

    sendValidMoves(socketId: string, roomId) {
        this.gameplayService.processValidMoves(socketId, this.roomService.getPlayerAttributes(socketId, roomId).movement, roomId);
        this.server.to(socketId).emit(SocketEvent.sendValidMoves, this.roomService.getRoomInfo(roomId).validMoves);
    }
}
