import { ConnectionService } from '@app-server/services/connection/connection.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { emptyPlayer } from '@common/constants';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Logger } from '@nestjs/common';
import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class ConnectionGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer() private server: Server;
    private rooms: { [key: string]: string[] } = {};

    constructor(private readonly logger: Logger, private readonly connectionService: ConnectionService, private readonly playerService: PlayerService) {}

    @SubscribeMessage(SocketEvent.joinRoom)
    async joinRoom(@ConnectedSocket() socket: Socket, @MessageBody() accessCode: string | null, callback: Function): Promise<JoinRoomResponse> {
        try {
            console.log('Received joinRoom event with parameters:');
            console.log('  - accessCode:', accessCode);
            console.log(' - socket id:', socket.id);
            console.log('callback', typeof callback);

            let playerList: Player[] = [];

            const response = this.connectionService.joinRoom(socket, accessCode);

            if (response.success) {
                this.playerService.addNewPlayer(socket, emptyPlayer, accessCode);
                socket.emit(SocketEvent.updateCurrentPlayer, { action: 'newPlayerAdded', playerId: socket.id, roomId: accessCode });

                playerList = this.playerService.getPlayerList(accessCode);
                //pour update le playerservice client
                this.server.to(accessCode).emit(SocketEvent.updatedPlayers, playerList);
                this.server.to(accessCode).emit(SocketEvent.roomUpdated, { action: 'joined', playerId: socket.id, playerList });
            }

            // console.log('Current list for room: ', accessCode, playerList);

            return response;
        } catch (error) {
            return { success: false, roomCode: accessCode, error: error.message };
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



    @SubscribeMessage(SocketEvent.leaveRoom)
    leaveRoom(socket: Socket, accessCode: string, callback: (response?: string) => void): void {
        try {
            this.connectionService.leaveRoom(socket, accessCode);
            socket.leave(accessCode);
            this.server.to(accessCode).emit(SocketEvent.roomUpdated, { action: 'left', playerId: socket.id });
            callback('Successfully left the room.');
        } catch (error) {
            callback(error.message);
        }
    }

    @SubscribeMessage(SocketEvent.avatarSelected)
    async handleAvatarSelected(socket: Socket, player: Player): Promise<void> {
        console.log('Received Avatar Change', socket.id);

        await this.playerService.handleAvatarSelected(socket, player);
        // console.log("Calling getplayerlist with ", player.roomId);
        const updatedList = this.playerService.getPlayerList(player.roomId);
        console.log("New updated list after avatar change:", updatedList);
        this.server.to(player.roomId).emit(SocketEvent.updatedPlayers, updatedList);
    }

    handleConnection(client: Socket): void {
        this.logger.log(`Client joined: ${client.id}`);
    }

    handleDisconnect(client: Socket): void {
        console.log(`Client disconnected: ${client.id}`);

        this.logger.log(`Client disconnected: ${client.id}`);
        this.playerService.removePlayer(client);
        this.server.emit('roomUpdated', { action: 'left', playerId: client.id });
    }

    // @SubscribeMessage('generateAccessCode')
    // handleGenerateAccessCode(socket: Socket, callback: (response: { accessCode: string }) => void): void {
    //     const accessCode = this.connectionService.generateAccessCode();
    //     callback({ accessCode });
    // }
}