import { Timer } from '@app-server/classes/timer/timer';
import { PLAYER_JOIN_WAIT_MS, ROUND_CHANGE_TIMER_SEC, ROUND_TIMER_SEC } from '@app-server/constants/constants';
import { GameEvents } from '@app-server/constants/game-events';
import { GameIds } from '@app-server/constants/interfaces';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { ItemService } from '@app-server/services/item/item.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { GameMode, ItemType } from '@common/constants';
import { Coords } from '@common/interfaces';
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

        if (!roomInfo.getPlayer(ids.player).isActive) {
            roomInfo.timer.end();
            return;
        }
        //C'est à cet endroit que je vais faire la vérification de comment gagner la partie lorsqu'on est en mode CTF. 
        //En mode CTF pour gagner la partie, il faut que le joueur ramasse l'objet flag et qu'il retourne à son point de départ.
        //Pour que la phrase précédente fonctionne, il faut que je m'assures d'obtenir la position initial du joueur. On peut voir dans l'interface de player qu'il possède un attribut startingPosition.

        if (roomInfo.gameMode === GameMode.CTF &&
            player.hasFlag &&
            this.gameplayService.checkPlayerAtInitialPosition(roomInfo, ids.player)) {

            roomInfo.winner = ids.player;
            this.gameplayService.finishGame(ids.room);
            return;
        }

        if (roomInfo.winner) {
            this.gameplayService.finishGame(ids.room);
            return;
        }

        this.gameplayService.processValidMoves(ids.room, ids.player, roomInfo.getPlayerAttributes(ids.player).movement);

        if (!this.roomService.getRoomInfo(ids.room).isTurnDone()) {
            this.server.to(ids.player).emit(SocketEvent.sendTurnData, roomInfo.turnData);
        }
    }

    @SubscribeMessage(SocketEvent.movePlayer)
    movePlayer(socket: Socket, coords: Coords): boolean {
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
                // Check if the last position in the path has an item to pick up
                const finalPosition = path[path.length - 1];
                const tile = roomInfo.getBoardTile(finalPosition);

                if (tile.item !== ItemType.NONE) {
                    this.itemService.handleItemPickup(roomInfo, socket.id, finalPosition);
                }
                if (!roomInfo.timer.unhold()) this.sendTurnData({ player: socket.id, room: roomId });
            }, path.length * MOVE_INTERVAL_MS);
        }

        return isValid;
    }

    @SubscribeMessage(SocketEvent.startGame)
    startGame(socket: Socket, isDebug: boolean): void {
        const roomId = socket.data.roomId;
        const gameData = this.gameplayService.startGame(roomId, isDebug);
        this.server.to(roomId).emit(SocketEvent.startGame, gameData);

        setTimeout(() => {
            const roomInfo = this.roomService.getRoomInfo(roomId);
            if (roomInfo && !roomInfo.isStarted) {
                roomInfo.isStarted = true;
                this.nextTurn(roomId);
            }
        }, PLAYER_JOIN_WAIT_MS);
    }

    @SubscribeMessage(SocketEvent.playerJoined)
    joinedGame(socket: Socket): void {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.getPlayer(socket.id).isActive = true;

        if (!roomInfo.isStarted && ++roomInfo.joinedPlayers === roomInfo.playerCount) {
            roomInfo.isStarted = true;
            this.nextTurn(roomId);
        }
    }

    @SubscribeMessage(SocketEvent.requestAction)
    requestAction(socket: Socket, coords: Coords): void {
        const roomId = socket.data.roomId;
        const isAction = this.gameplayService.doAction(roomId, socket.id, coords);
        if (isAction) this.sendTurnData({ player: socket.id, room: roomId });
    }

    @SubscribeMessage(SocketEvent.evadeAttempt)
    evadeAttempt(socket: Socket): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        this.gameplayService.evadeAttempt(roomId, socket.id);
    }

    @SubscribeMessage(SocketEvent.attackAttempt)
    attackAttempt(socket: Socket): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        this.gameplayService.attackAttempt(roomId, socket.id);
    }

    @SubscribeMessage(SocketEvent.endTurn)
    endTurnRequest(socket: Socket): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        const roomInfo = this.roomService.getRoomInfo(roomId);
        if (roomInfo.turnOrder[roomInfo.currentTurn] === socket.id) roomInfo.timer.end();
    }

    @SubscribeMessage(SocketEvent.warpPlayer)
    warpRequest(socket: Socket, coords: Coords): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        const ids = { player: socket.id, room: roomId };
        const isValid = this.gameplayService.warpRequest(ids, coords);
        if (isValid) this.sendTurnData(ids);
    }

    @SubscribeMessage(SocketEvent.updateDebugMode)
    updateDebugRequest(socket: Socket, isdebug: boolean): void {
        const roomId = socket.data.roomId;
        if (!roomId) return;

        const roomInfo = this.roomService.getRoomInfo(roomId);
        if (roomInfo.getPlayer(socket.id).isOrganizer) {
            roomInfo.isDebug = isdebug;
            roomInfo.emitToRoom(SocketEvent.updateDebugMode, roomInfo.isDebug);
        }
    }

    // @SubscribeMessage(SocketEvent.requestItemPickup)
    // handleItemPickup(socket: Socket, payload: { coords: Coords, playerId: string }): void {

    //     const roomId = socket.data.roomId;
    //     const roomInfo = this.roomService.getRoomInfo(roomId);
    //     const playerId = socket.id;

    //     this.characterMovementService.handleItemPickup(roomInfo, playerId, payload.coords);
    // }

    // @SubscribeMessage(SocketEvent.useItem)
    // handleUseItem(socket: Socket, data: { slot: number, item: ItemType }) {
    //     const roomId = socket.data.roomId;
    //     const playerId = socket.id;
    //     const roomInfo = this.roomService.getRoomInfo(roomId);
    //     const player = roomInfo.getPlayer(playerId);

    //     // Remove item from inventory
    //     if (player.inventory[data.slot] === data.item) {
    //         player.inventory[data.slot] = ItemType.NONE;

    //         // Emit inventory update to the player
    //         socket.emit(SocketEvent.inventoryUpdate, {
    //             items: player.inventory
    //         });

    //         // Handle item effect based on type
    //         this.handleItemEffect(roomInfo, playerId, data.item);
    //     }
    // }

    // private handleItemEffect(roomInfo: RoomInfo, playerId: string, item: ItemType) {
    //     const player = roomInfo.getPlayer(playerId);

    //     switch (item) {
    //         case ItemType.FONC2:
    //             player.attributes.health = Math.min(
    //                 player.attributes.health + 2,
    //                 player.attributes.maxHealth
    //             );
    //             break;
    //         // Add other item effects here
    //     }

    //     // Notify all players about the item use
    //     this.server.to(roomInfo.id).emit(SocketEvent.playerUpdated, player);
    // }

    nextTurn(roomId: string): void {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const playerId = this.gameplayService.beginTurn(roomId);
        const player = roomInfo.getPlayer(playerId);

        this.server.to(roomId).emit(SocketEvent.nextTurn, player.name);
        roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, player, playerId);

        const timer: Timer = roomInfo.timer;

        timer.set(() => {
            this.sendTurnData({ player: playerId, room: roomId });

            timer.set(() => {
                this.endTurn(playerId);
                this.nextTurn(roomId);
            }, ROUND_TIMER_SEC);
        }, ROUND_CHANGE_TIMER_SEC);
    }

    endTurn(playerId: string): void {
        this.server.to(playerId).emit(SocketEvent.endTurn);
    }
}
