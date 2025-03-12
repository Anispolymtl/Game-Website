import { ConnectionService } from '@app-server/services/connection/connection.service';
import { PlayerService } from '@app-server/services/player/player.service';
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
        private readonly connectionService: ConnectionService,
        private readonly playerService: PlayerService) {}

    @SubscribeMessage(SocketEvent.joinRoom)
    async joinRoom(@ConnectedSocket() socket: Socket, @MessageBody() accessCode: string | null): Promise<JoinRoomResponse> {
        try {
            // console.log('Received joinRoom event with parameters:');
            // console.log('  - accessCode:', accessCode);
            // console.log(' - socket id:', socket.id);

            let playerList: Player[] = [];

            // console.log(' Calling connectionService.Joinroom');
            const response = this.connectionService.joinRoom(socket, accessCode);
            // console.log(' Server response', response);

            if (response.success) {
                socket.data.roomId = response.roomId;
                this.playerService.addNewPlayer(socket, emptyPlayer, response.roomId);
                const player: Player = this.playerService.getPlayer(socket.id, response.roomId);
                // console.log('Added New Player');
                socket.data.isOrganizer = player.isOrganizer;
                socket.emit(SocketEvent.updateCurrentPlayer, { action: 'currentPlayerUpdated', player });
                playerList = this.playerService.getPlayerList(response.roomId);
                // console.log(`New playerList in room ${response.roomCode}`, playerList);
                // pour update le playerservice client
                this.server.to(response.roomId).emit(SocketEvent.updatePlayersList, playerList);
                this.server.to(response.roomId).emit(SocketEvent.roomUpdated, { action: 'joined', playerId: socket.id, playerList });
            }

            // console.log('Current list for room: ', accessCode, playerList);

            return response;
        } catch (error) {
            return { success: false, roomId: accessCode, error: error.message };
        }
    }

    @SubscribeMessage(SocketEvent.leaveRoom)
    leaveRoom(@ConnectedSocket() socket: Socket, @MessageBody() roomId: string): void {
        try {
            const roomId2 = socket.data.roomId;
            console.log('socket RoomId: ', roomId2);
            console.log('Parameter RoomId: ', roomId2);
            this.connectionService.leaveRoom(socket, roomId);

            this.server.to(roomId).emit(SocketEvent.updatePlayersList, this.playerService.getPlayerList(roomId));
        } catch (error) {
            throw new Error(error);
        }
    }

    @SubscribeMessage(SocketEvent.avatarSelected)
    async handleAvatarSelected(@ConnectedSocket() socket: Socket, @MessageBody() player: Player): Promise<void> {
        // console.log('Received Avatar Change', socket.id);
        // console.log('Player: ', player);

        await this.playerService.handleAvatarSelected(socket, player);

        const updatedList = this.playerService.getPlayerList(player.roomId);
        // console.log("New updated list after avatar change:", updatedList);
        this.server.to(player.roomId).emit(SocketEvent.updatePlayersList, updatedList);
    }

    @SubscribeMessage(SocketEvent.validateCurrentPlayer)
    validateCurrentPlayer(@ConnectedSocket() socket: Socket, @MessageBody() player: Player): Player {
        try {
            const response = this.playerService.isNameTaken(player);

            this.server.to(player.roomId).emit(SocketEvent.updatePlayersList, this.playerService.getPlayerList(player.roomId));

            socket.emit(SocketEvent.validateCurrentPlayer, { action: 'playerValidated', response });
            return player;
        } catch (error) {
            throw new Error('Error Validating the player.');
        }
    }

    @SubscribeMessage(SocketEvent.toggleRoomLock)
    toggleRoomLock(@ConnectedSocket() socket: Socket): void {
        try {
            const roomId = socket.data.roomId;
            console.log('calling toggle lock ', roomId);
            const isLocked = this.playerService.toggleRoomLock(roomId);

            if (isLocked) {
                this.server.to(roomId).emit(SocketEvent.roomLocked, { action: 'roomLocked' });
            } else {
                this.server.to(roomId).emit(SocketEvent.roomUnlocked, { action: 'roomUnlocked' });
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
            throw new Error(`Error while kicking player :  ${playerId}`)
        }
    }

    handleConnection(client: Socket): void {
        this.logger.log(`Client joined: ${client.id}`);
    }

    handleDisconnect(client: Socket): void {
        // console.log(`Client disconnected: ${client.id}`);
        const roomId = client.data.roomId;

        this.logger.log(`Client disconnected: ${client.id}`);
        const response = this.playerService.isPlayerTheOrganizer(client.id);
        const removed = this.playerService.removePlayer(client);
    
        if (response && removed) {
            this.server.to(roomId).emit(SocketEvent.playerRemoved, 'allPlayers');
        } else if (removed) {
            this.server.to(roomId).emit(SocketEvent.updatePlayersList, this.playerService.getPlayerList(roomId));
        }
    }

    // @SubscribeMessage(SocketEvent.addPlayer)
    // async addPlayer(@ConnectedSocket() socket: Socket, @MessageBody() payload: { player: Player, accessCode: string }, callback: (response: any) => void): Promise<Player> {
    //     try {
    //         //const isValidPlayer = this.connectionService.validatePlayer(payload.player, payload.accessCode);
    //         return ;
    //     } catch (error) {

    //     }
    // }


}