import { Timer } from '@app-server/classes/timer/timer';
import { PLAYER_JOIN_WAIT_MS, ROUND_CHANGE_TIMER_SEC, ROUND_TIMER_SEC } from '@app-server/constants/constants';
import { GameEvents } from '@app-server/constants/enums';
import { GameIds } from '@app-server/constants/interfaces';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { ItemService } from '@app-server/services/item/item.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { MOVEMENT_DELAY_MS } from '@common/constants';
import { GameMode, ItemType } from '@common/enums';
import { Coords, ItemPickedUpResponse, Log } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { OnEvent } from '@nestjs/event-emitter';
import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class GameplayGateway {
    @WebSocketServer() private server: Server;

    constructor(
        private readonly gameplayService: GameplayService,
        private readonly roomService: RoomStateService,
        private readonly itemService: ItemService,
    ) {}

    @OnEvent(GameEvents.SendData)
    sendTurnData(ids: GameIds): void {
        const roomInfo = this.roomService.getRoomInfo(ids.room);
        const player = roomInfo.getPlayer(ids.player);

        if (!player.isActive) {
            roomInfo.timer.end();
            return;
        }

        this.gameplayService.checkCTFWinCondition(roomInfo, ids.player);

        if (roomInfo.winner) {
            this.gameplayService.finishGame(ids.room);
            return;
        }

        this.gameplayService.processValidMoves(ids.room, ids.player, roomInfo.getPlayerAttributes(ids.player).movement);

        if (!this.roomService.getRoomInfo(ids.room).isTurnDone()) {
            this.server.to(ids.player).emit(SocketEvent.SendTurnData, roomInfo.turnData);
        }
    }

    @SubscribeMessage(SocketEvent.MovePlayer)
    movePlayer(socket: Socket, coords: Coords): boolean {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const path = this.gameplayService.movePlayer(roomId, socket.id, coords);
        const isValid = path.length !== 0;

        if (isValid) {
            roomInfo.timer.hold();

            this.server.to(roomId).emit(SocketEvent.MovePlayer, {
                avatar: this.roomService.getPlayer(socket.id, roomId).avatar,
                moves: path,
            });

            setTimeout(() => {
                const finalPosition = path[path.length - 1];
                const tile = roomInfo.getBoardTile(finalPosition);

                if (tile.item !== ItemType.NONE && tile.item !== ItemType.START) {
                    this.itemService.handleItemPickup(roomInfo, socket.id, finalPosition);
                }
                if (!roomInfo.timer.unhold()) this.sendTurnData({ player: socket.id, room: roomId });
            }, path.length * MOVEMENT_DELAY_MS);
        }

        return isValid;
    }

    @SubscribeMessage(SocketEvent.StartGame)
    startGame(socket: Socket, isDebug: boolean): void {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (roomInfo.gameMode === GameMode.CTF && roomInfo.getPlayerList().length % 2 !== 0) {
            const errorLog: Log = {
                title: 'Impossible de commencer la partie',
                errors: ['Le mode CTF nécessite un nombre pair de joueurs.']
            };
            socket.emit(SocketEvent.CtfError, errorLog);
            return;
        }

        const gameData = this.gameplayService.startGame(roomId, isDebug);
        this.server.to(roomId).emit(SocketEvent.StartGame, gameData);

        setTimeout(() => {
            if (roomInfo && !roomInfo.isStarted) {
                roomInfo.isStarted = true;
                this.nextTurn(roomId);
            }
        }, PLAYER_JOIN_WAIT_MS);
    }

    @SubscribeMessage(SocketEvent.PlayerJoined)
    joinedGame(socket: Socket): void {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.getPlayer(socket.id).isActive = true;

        if (!roomInfo.isStarted && ++roomInfo.joinedPlayers === roomInfo.playerCount) {
            roomInfo.isStarted = true;
            this.nextTurn(roomId);
        }
    }

    @SubscribeMessage(SocketEvent.RequestAction)
    requestAction(socket: Socket, coords: Coords): void {
        const roomId = socket.data.roomId;
        const isAction = this.gameplayService.doAction(roomId, socket.id, coords);
        if (isAction) this.sendTurnData({ player: socket.id, room: roomId });
    }

    @SubscribeMessage(SocketEvent.EvadeAttempt)
    evadeAttempt(socket: Socket): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        this.gameplayService.evadeAttempt(roomId, socket.id);
    }

    @SubscribeMessage(SocketEvent.AttackAttempt)
    attackAttempt(socket: Socket): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        this.gameplayService.attackAttempt(roomId, socket.id);
    }

    @SubscribeMessage(SocketEvent.EndTurn)
    endTurnRequest(socket: Socket): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        const roomInfo = this.roomService.getRoomInfo(roomId);
        if (roomInfo.turnOrder[roomInfo.currentTurn] === socket.id) roomInfo.timer.end();
    }

    @SubscribeMessage(SocketEvent.WarpPlayer)
    warpRequest(socket: Socket, coords: Coords): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        const ids = { player: socket.id, room: roomId };
        const isValid = this.gameplayService.warpRequest(ids, coords);
        if (isValid) this.sendTurnData(ids);
    }

    @SubscribeMessage(SocketEvent.UpdateDebugMode)
    updateDebugRequest(socket: Socket, isdebug: boolean): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        const roomInfo = this.roomService.getRoomInfo(roomId);
        if (roomInfo.getPlayer(socket.id).isOrganizer) {
            roomInfo.isDebug = isdebug;
            roomInfo.emitToRoom(SocketEvent.UpdateDebugMode, roomInfo.isDebug);
        }
    }

    @SubscribeMessage(SocketEvent.ItemRejected)
    updateItemDropped(socket: Socket, item: ItemPickedUpResponse): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        const roomInfo = this.roomService.getRoomInfo(roomId);

        this.itemService.handleItemRejection(roomInfo, item, socket.id);
    }


    // Cannot be private for testing purposes
    nextTurn(roomId: string): void {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const playerId = this.gameplayService.beginTurn(roomId);
        const player = roomInfo.getPlayer(playerId);

        this.server.to(roomId).emit(SocketEvent.NextTurn, player.name);
        roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, player, playerId);

        const timer: Timer = roomInfo.timer;

        timer.set(() => {
            this.sendTurnData({ player: playerId, room: roomId });

            timer.set(() => {
                this.endTurn(playerId);
                this.nextTurn(roomId);
            }, ROUND_TIMER_SEC);
        }, ROUND_CHANGE_TIMER_SEC);
    }

    // Cannot be private for testing purposes
    endTurn(playerId: string): void {
        this.server.to(playerId).emit(SocketEvent.EndTurn);
    }
}
