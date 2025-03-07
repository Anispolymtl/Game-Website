import { emptyPlayer } from '@common/constants';
import { ConnectionService } from '@app-server/services/connection/connection.service';
import { PlayerService } from '@app-server/services/player/player.service';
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
    async joinRoom(@ConnectedSocket() socket: Socket, @MessageBody() accessCode: string | null): Promise<JoinRoomResponse> {
        try {
            console.log('Received joinRoom event with parameters:');
            console.log('  - accessCode:', accessCode);

            let playerList: Player[] = [];

            const validRoom = await this.connectionService.isAccessCodeValid(accessCode);
            if(!validRoom) return { success: false, roomCode: '', error: `La salle ${accessCode} que vous essayer de joindre n\'existe pas. Veuillez réessayer.` };

            const roomFull = await this.playerService.isRoomFull(accessCode);
            if(roomFull) return { success: false, roomCode: '', error: `La salle ${accessCode} que vous essayer de joindre est pleine. Veuillez réessayer ou choisir une autre salle.`};

            const alreadyInRoom = await this.playerService.isAlreadyInRoom(accessCode, socket);

            socket.join(accessCode);

            if(!alreadyInRoom){
                await this.playerService.addNewPlayer(socket,emptyPlayer,accessCode);
            }

            playerList = await this.playerService.getPlayerList(accessCode);
            this.server.to(accessCode).emit(SocketEvent.updatedRoom, { action: 'joined', playerId: socket.id, playerList });

            console.log(accessCode, playerList);

            return { success: true, roomCode: accessCode, error: '' };

        } catch (error) {
            return { success: false, roomCode: '', error: error.message };
        }
    }

    @SubscribeMessage(SocketEvent.createRoom)
    async createRoom(@ConnectedSocket() socket: Socket, callback: (response: any) => void): Promise<JoinRoomResponse> {
        try {
            console.log('Received createRoom event with parameters:');
            console.log('  - client Id:', socket);
            console.log('  - callback type:', typeof callback);

            const roomCode = await this.connectionService.createRoom();
            socket.join(roomCode);

            this.server.to(roomCode).emit(SocketEvent.createRoom, { action: 'created', playerId: socket.id });

            return { success: true, roomCode: roomCode, error: '' };
        } catch (error) {
            return { success: false, roomCode: '', error: error.message };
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
            this.server.to(accessCode).emit('roomUpdated', { action: 'left', playerId: socket.id });
            callback('Successfully left the room.');
        } catch (error) {
            callback(error.message);
        }
    }

    @SubscribeMessage(SocketEvent.avatarSelected)
    handleAvatarSelected(socket: Socket, avatar: string): void {
       /// this.playerService.handleAvatarSelected(socket, avatar);
        const roomCode = this.connectionService.getRoomCode(socket);
        const playerList = this.playerService.getPlayerList(roomCode);
        this.server.to(roomCode).emit('updatePlayerList', playerList);
    }

    handleConnection(client: Socket): void {
        this.logger.log(`Client joined: ${client.id}`);
    }

    handleDisconnect(client: Socket): void {
        this.logger.log(`Client disconnected: ${client.id}`);
        this.server.emit('roomUpdated', { action: 'left', playerId: client.id });
    }

    // @SubscribeMessage('generateAccessCode')
    // handleGenerateAccessCode(socket: Socket, callback: (response: { accessCode: string }) => void): void {
    //     const accessCode = this.connectionService.generateAccessCode();
    //     callback({ accessCode });
    // }
}