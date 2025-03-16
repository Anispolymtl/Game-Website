import { ConnectionService } from '@app-server/services/connection/connection.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { emptyPlayer } from '@common/constants';
import { JoinRoomResponse, Log, Player } from '@common/interfaces';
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

    @SubscribeMessage(SocketEvent.createRoom)
    async createRoom(@ConnectedSocket() socket: Socket, @MessageBody() gameInfoId: string) {
        const roomId = this.connectionService.createRoom(socket);
        const roomInfo = await this.roomService.createRoom(gameInfoId, this.server, roomId);
        socket.data.isAdmin = true;
        socket.data.roomId = roomId;

        if (!roomInfo) {
            socket.leave(roomId);
            return { title: 'Ce jeu n\'existe plus, veuillez en choisir un autre', errors: [] } as Log;
        }

        this.playerService.addNewPlayer(socket, emptyPlayer, roomId);
        const player: Player = this.playerService.getPlayer(socket.id, roomId);
        socket.emit(SocketEvent.updateCurrentPlayer, player);

        const playerList = this.roomService.getPlayerList(roomId);

        this.server.to(roomId).emit(SocketEvent.updatePlayersList, playerList);
        this.server.to(roomId).emit(SocketEvent.roomJoined, { success: true, roomId, error: '' });
    }

    @SubscribeMessage(SocketEvent.joinRoom)
    async joinRoom(@ConnectedSocket() socket: Socket, @MessageBody() accessCode: string | null): Promise<JoinRoomResponse> {
        try {
            let playerList: Player[] = [];

            // console.log(' Calling connectionService.Joinroom');
            const response = this.connectionService.joinRoom(socket, accessCode);
            // console.log(' Server response', response);

            if (response.success) {
                socket.data.isAdmin = false;
                socket.data.roomId = response.roomId;
                this.playerService.addNewPlayer(socket, emptyPlayer, response.roomId);
                const player: Player = this.playerService.getPlayer(socket.id, response.roomId);
                // console.log('Added New Player', player);

                socket.emit(SocketEvent.updateCurrentPlayer, player);
                playerList = this.roomService.getPlayerList(response.roomId);
                // console.log(`New playerList in room ${response.roomId}`, playerList);

                this.server.to(response.roomId).emit(SocketEvent.updatePlayersList, playerList);
                this.server.to(response.roomId).emit(SocketEvent.roomJoined, response);
            }

            // console.log('Current list for room: ', accessCode, playerList);

            return response;
        } catch (error) {
            return { success: false, roomId: accessCode, error: error.message };
        }
    }

    @SubscribeMessage(SocketEvent.leaveRoom)
    leaveRoom(@ConnectedSocket() socket: Socket): void {
        try {
            const roomId = socket.data.roomId;
            if (roomId) {
                const isOrganizer = this.playerService.isPlayerOrganizer(roomId, socket.id);
                const removed = this.connectionService.leaveRoom(socket, roomId);

                if (isOrganizer && removed) {
                    this.server.to(roomId).emit(SocketEvent.playerRemoved, 'allPlayers');
                }
                this.server.to(roomId).emit(SocketEvent.updatePlayersList, this.roomService.getPlayerList(roomId));
            }
        } catch (error) {
            throw new Error(error);
        }
    }

    @SubscribeMessage(SocketEvent.avatarSelected)
    async handleAvatarSelected(@ConnectedSocket() socket: Socket, @MessageBody() player: Player): Promise<void> {
        try {
            console.log(player);
            await this.playerService.handleAvatarSelected(socket, player);
            const updatedList = this.roomService.getPlayerList(player.roomId);
            this.server.to(player.roomId).emit(SocketEvent.updatePlayersList, updatedList);
        } catch (error) {
            throw new Error(error);
        }
    }

    @SubscribeMessage(SocketEvent.validateCurrentPlayer)
    validateCurrentPlayer(@ConnectedSocket() socket: Socket, @MessageBody() player: Player): void {
        try {
            const roomId = player.roomId;
            const response = this.playerService.validatePlayerInfo(player);
            const isAutoLocked = this.playerService.roomAutoLock(roomId);

            if (response.success) {
                this.server.to(player.roomId).emit(SocketEvent.updatePlayersList, this.roomService.getPlayerList(roomId));
            }

            socket.emit(SocketEvent.validateCurrentPlayer, response);

            if (isAutoLocked) {
                this.server.to(roomId).emit(SocketEvent.roomAutoLock, 'roomLocked');
            }
        } catch (error) {
            throw new Error('Error Validating the player.');
        }
    }

    @SubscribeMessage(SocketEvent.toggleRoomLock)
    toggleRoomLock(@ConnectedSocket() socket: Socket): void {
        try {
            const roomId = socket.data.roomId;
            // console.log('calling toggle lock ', roomId);
            const isLocked = this.playerService.toggleRoomLock(roomId);

            if (isLocked) {
                this.server.to(roomId).emit(SocketEvent.roomLocked, 'roomLocked');
            } else {
                this.server.to(roomId).emit(SocketEvent.roomUnlocked, 'roomUnlocked');
            }

        } catch (error) {
            throw new Error('Error while locking or unlocking the room.');
        }
    }

    @SubscribeMessage(SocketEvent.kickPlayerFromRoom)
    kickPlayer(@ConnectedSocket() socket: Socket, @MessageBody() playerId: string): void {
        try {
            const roomId = socket.data.roomId;
            this.server.to(roomId).emit(SocketEvent.playerRemoved, playerId);

        } catch (error) {
            throw new Error(`Error while kicking player :  ${playerId}`);
        }
    }

    @SubscribeMessage(SocketEvent.getPlayerList)
    sendPlayerList(@ConnectedSocket() socket: Socket) {
        const roomId = socket.data.roomId;
        if (!roomId) return [];
        console.log(roomId);
        if (this.roomService.has(roomId)) socket.emit(SocketEvent.updatePlayersList, this.roomService.getPlayerList(roomId));
    }

    // @SubscribeMessage(SocketEvent.getConnectedRoomId)
    // getConnectedRoomId(socket: Socket) {
    //     console.log('getting room id');
    //     return socket.data.roomId;
    // }

    handleConnection(socket: Socket): void {
        this.logger.log(`Client joined: ${socket.id}`);
    }

    handleDisconnect(socket: Socket): void {
        const roomId = socket.data.roomId;
        let removed = false;

        this.logger.log(`Client disconnected: ${socket.id}`);
        if (roomId) {
            const isOrganizer = this.playerService.isPlayerOrganizer(roomId, socket.id);
            // console.log('Disconnected: isOrganizer ', isOrganizer);
            if (socket.data.roomId) {
                removed = this.connectionService.leaveRoom(socket, roomId);
            }

            // console.log(`Client removed: ${client.id}`, removed);

            if (isOrganizer && removed) {
                this.server.to(roomId).emit(SocketEvent.playerRemoved, 'allPlayers');
            } else if (removed) {
                this.server.to(roomId).emit(SocketEvent.updatePlayersList, this.roomService.getPlayerList(roomId));
            }
        }
    }
}