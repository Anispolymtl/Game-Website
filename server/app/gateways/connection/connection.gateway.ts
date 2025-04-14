import { ConnectionService } from '@app-server/services/connection/connection.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { emptyPlayer } from '@common/constants';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Logger } from '@nestjs/common';
import {
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayDisconnect,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class ConnectionGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() private server: Server;

    constructor(
        private readonly logger: Logger,
        private readonly roomService: RoomStateService,
        private readonly connectionService: ConnectionService,
        private readonly playerService: PlayerService
    ) {}

    @SubscribeMessage(SocketEvent.CreateRoom)
    async createRoom(@ConnectedSocket() socket: Socket, @MessageBody() gameInfoId: string): Promise<number> {
        const roomId = this.connectionService.createRoom(socket);
        const roomInfo = await this.roomService.createRoom(gameInfoId, this.server, roomId);
        socket.data.isAdmin = true;
        socket.data.roomId = roomId;

        if (!roomInfo) {
            socket.leave(roomId);
        } else {
            roomInfo.isLocked = false;
        }

        this.playerService.addNewPlayer(socket, emptyPlayer, roomId);
        const player: Player = this.playerService.getPlayer(socket.id, roomId);
        socket.emit(SocketEvent.UpdateCurrentPlayer, player);

        const playerList = this.roomService.getPlayerList(roomId);

        this.server.to(roomId).emit(SocketEvent.UpdatePlayersList, playerList);
        this.server.to(roomId).emit(SocketEvent.RoomJoined, { success: true, roomId, error: '' });

        return roomInfo.maxPlayers;
    }

    @SubscribeMessage(SocketEvent.JoinRoom)
    async joinRoom(@ConnectedSocket() socket: Socket, @MessageBody() accessCode: string | null): Promise<JoinRoomResponse> {
        try {
            let playerList: Player[] = [];
            const response = this.connectionService.joinRoom(socket, accessCode);

            if (response.success) {
                socket.data.isAdmin = false;
                socket.data.roomId = response.roomId;
                this.playerService.addNewPlayer(socket, emptyPlayer, response.roomId);
                const player: Player = this.playerService.getPlayer(socket.id, response.roomId);

                socket.emit(SocketEvent.UpdateCurrentPlayer, player);
                playerList = this.roomService.getPlayerList(response.roomId);

                this.server.to(response.roomId).emit(SocketEvent.UpdatePlayersList, playerList);
                this.server.to(response.roomId).emit(SocketEvent.RoomJoined, response);
            }

            return response;
        } catch (error) {
            return { success: false, roomId: accessCode, error: error.message };
        }
    }

    @SubscribeMessage(SocketEvent.LeaveRoom)
    leaveRoom(@ConnectedSocket() socket: Socket): void {
        const roomId = socket.data.roomId;
        if (this.connectionService.handleDisconnect(socket, this.server)) {
            this.logger.log(`Room closed: ${roomId}`);
        }
    }

    @SubscribeMessage(SocketEvent.AvatarSelected)
    async handleAvatarSelected(@ConnectedSocket() socket: Socket, @MessageBody() player: Player): Promise<void> {
        try {
            await this.playerService.handleAvatarSelected(socket, player);
            const updatedList = this.roomService.getPlayerList(player.roomId);
            this.server.to(player.roomId).emit(SocketEvent.UpdatePlayersList, updatedList);
        } catch (error) {
            throw new Error(error);
        }
    }

    @SubscribeMessage(SocketEvent.ValidateCurrentPlayer)
    validateCurrentPlayer(@ConnectedSocket() socket: Socket, @MessageBody() player: Player): void {
        try {
            const roomId = player.roomId;
            const response = this.playerService.validatePlayerInfo(player);
            const isAutoLocked = this.playerService.roomAutoLock(roomId);

            if (response.success) {
                this.server.to(player.roomId).emit(SocketEvent.UpdatePlayersList, this.roomService.getPlayerList(roomId));
                socket.emit(SocketEvent.UpdateCurrentPlayer, this.playerService.getPlayer(socket.id, roomId));
            }

            socket.emit(SocketEvent.ValidateCurrentPlayer, response);

            if (isAutoLocked) {
                this.server.to(roomId).emit(SocketEvent.RoomAutoLock, 'roomLocked');
            }
        } catch (error) {
            throw new Error('Error Validating the player.');
        }
    }

    @SubscribeMessage(SocketEvent.ToggleRoomLock)
    toggleRoomLock(@ConnectedSocket() socket: Socket): void {
        try {
            const roomId = socket.data.roomId;
            const isLocked = this.playerService.toggleRoomLock(roomId);

            if (isLocked) {
                this.server.to(roomId).emit(SocketEvent.RoomLocked, 'roomLocked');
            } else {
                this.server.to(roomId).emit(SocketEvent.RoomUnlocked, 'roomUnlocked');
            }

        } catch (error) {
            throw new Error('Error while locking or unlocking the room.');
        }
    }

    @SubscribeMessage(SocketEvent.KickPlayerFromRoom)
    kickPlayer(@ConnectedSocket() socket: Socket, @MessageBody() playerId: string): void {
        try {
            const roomId = socket.data.roomId;
            this.server.to(roomId).emit(SocketEvent.PlayerRemoved, playerId);
        } catch (error) {
            throw new Error(`Error while kicking player :  ${playerId}`);
        }
    }

    @SubscribeMessage(SocketEvent.GetPlayerList)
    sendPlayerList(@ConnectedSocket() socket: Socket): Player[] {
        const roomId = socket.data.roomId;
        if (!roomId) return;
        if (this.roomService.has(roomId)) {
            socket.emit(SocketEvent.UpdatePlayersList, this.roomService.getPlayerList(roomId));
        }
        return this.roomService.getPlayerList(roomId) || [];
    }

    handleConnection(socket: Socket): void {
        this.logger.log(`Client joined: ${socket.id}`);
    }

    handleDisconnect(socket: Socket): void {
        const roomId = socket.data.roomId;
        this.logger.log(`Client disconnected: ${socket.id}`);
        if (this.connectionService.handleDisconnect(socket, this.server)) {
            this.logger.log(`Room closed: ${roomId}`);
        }
    }
}
