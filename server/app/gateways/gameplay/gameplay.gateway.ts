import { Timer } from '@app-server/classes/timer';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Coords, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true, namespace: 'main' })
export class GameplayGateway {
    @WebSocketServer() private server: Server;

    constructor(private readonly gameplayService: GameplayService, private readonly roomService: RoomStateService) {}

    // TEMP FOR TESTS
    @SubscribeMessage('set-player')
    async setPlayer(socket: Socket, player: Player) {
        console.log('set-player 1');
        await this.roomService.createRoom('67d093b75645a057dae95957', this.server, '0000');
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
        const roomId = socket.data.roomId;
        const gameData = this.gameplayService.startGame(roomId);
        this.server.to(roomId).emit(SocketEvent.startGame, gameData);

        setInterval(() => {
            const roomInfo = this.roomService.getRoomInfo(roomId)
            if (!roomInfo.isStarted) {
                this.nextTurn(roomId);
                roomInfo.isStarted = true;
            }
        }, 10000);
    }

    @SubscribeMessage(SocketEvent.playerJoined)
    joinedGame(socket: Socket) {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (!roomInfo.isStarted && ++roomInfo.joinedPlayers === Object.keys(roomInfo.players).length) {
            roomInfo.isStarted = true;
            this.nextTurn(roomId);
        }
    }

    nextTurn(roomId: string) {
        const playerId = this.gameplayService.beginTurn(roomId);
        this.server.to(roomId).emit(SocketEvent.nextTurn, this.roomService.getPlayer(playerId, roomId).name);

        const timer: Timer = this.roomService.getRoomInfo(roomId).timer;

        timer.set(() => {
            this.server.to(roomId).emit(SocketEvent.beginTurn);
            this.sendValidMoves(playerId, roomId);
            timer.set(() => this.nextTurn(roomId), 30);
        }, 3);
    }

    sendValidMoves(playerId: string, roomId: string) {
        this.gameplayService.processValidMoves(roomId, playerId, this.roomService.getPlayerAttributes(playerId, roomId).movement);
        this.server.to(playerId).emit(SocketEvent.sendValidMoves, this.roomService.getRoomInfo(roomId).validMoves);
    }
}
