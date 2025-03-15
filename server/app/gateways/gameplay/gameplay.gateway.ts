import { Timer } from '@app-server/classes/timer';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Coords } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class GameplayGateway {
    @WebSocketServer() private server: Server;

    constructor(private readonly gameplayService: GameplayService, private readonly roomService: RoomStateService) {}

    @SubscribeMessage(SocketEvent.movePlayer)
    movePlayer(socket: Socket, coords: Coords) {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const path = this.gameplayService.movePlayer(roomId, socket.id, coords);
        const isValid = path.length !== 0;

        if (isValid) {
            roomInfo.timer.hold();
            const MOVE_INTERVAL_MS = 150;
            this.server.to(roomId).emit(SocketEvent.movePlayer, {
                avatar: this.roomService.getPlayer(socket.id, roomId).avatar,
                moves: path,
            });
            setTimeout(() => {
                if (!roomInfo.timer.unhold()) this.sendValidMoves(socket.id, roomId);
            }, path.length * MOVE_INTERVAL_MS);
        }

        return isValid;
    }

    @SubscribeMessage(SocketEvent.startGame)
    startGame(socket: Socket) {
        const roomId = socket.data.roomId;
        const gameData = this.gameplayService.startGame(roomId);
        this.server.to(roomId).emit(SocketEvent.startGame, gameData);

        setTimeout(() => {
            const roomInfo = this.roomService.getRoomInfo(roomId);
            if (!roomInfo.isStarted) {
                roomInfo.isStarted = true;
                this.nextTurn(roomId);
            }
        }, 10000);
    }

    @SubscribeMessage(SocketEvent.playerJoined)
    joinedGame(socket: Socket) {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.getPlayer(socket.id).isPlaying = true;

        if (!roomInfo.isStarted && ++roomInfo.joinedPlayers === roomInfo.playerCount) {
            roomInfo.isStarted = true;
            this.nextTurn(roomId);
        }
    }

    nextTurn(roomId: string) {
        const playerId = this.gameplayService.beginTurn(roomId);
        console.log(playerId);
        this.server.to(roomId).emit(SocketEvent.nextTurn, this.roomService.getPlayer(playerId, roomId).name);

        const timer: Timer = this.roomService.getRoomInfo(roomId).timer;
        console.log('timer in nextTurn' + timer.isComplete);
        timer.set(() => {
            console.log('timer in set callback 1' + timer.isComplete);
            this.server.to(roomId).emit(SocketEvent.beginTurn);
            this.sendValidMoves(playerId, roomId);
            timer.set(() => {
                console.log('timer in set callback 2' + timer.isComplete);
                this.endTurn(playerId);
                this.nextTurn(roomId);
            }, 30);
        }, 3);
    }

    endTurn(playerId: string) {
        this.server.to(playerId).emit(SocketEvent.endTurn);
    }

    sendValidMoves(playerId: string, roomId: string) {
        console.log(playerId);
        this.gameplayService.processValidMoves(roomId, playerId, this.roomService.getPlayerAttributes(playerId, roomId).movement);
        this.server.to(playerId).emit(SocketEvent.sendValidMoves, this.roomService.getRoomInfo(roomId).validMoves);
    }
}
