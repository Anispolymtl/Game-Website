import { MAX_ROOM_CHARACTERS, MAX_ROOM_NUMBER } from '@common/constants';
import { Injectable } from '@nestjs/common';
import { Socket, Server } from 'socket.io';
import { PlayerService } from '../player/player.service';

@Injectable()
export class ConnectionService {
    private activeRooms: string[];
    private io: Socket;

    constructor(private readonly playerService: PlayerService) {
        this.activeRooms = ["1234", "5678"];
       
    }
   
    async createRoom(): Promise<string> {
        const newRoomCode = this.generateAccessCode();
        this.activeRooms.push(newRoomCode);

        return newRoomCode;
    }


    // doit ajouter logique de si la room est vide, retirer de activeRooms.
    async leaveRoom(socket: Socket, accessCode: string): Promise<void> {
        if (!this.isAccessCodeValid(accessCode)) {
            throw Error('Invalid code given');
        }

        socket.leave(accessCode);
        const remainingPlayers = await this.playerService.removePlayer(socket);
        if(remainingPlayers === 0) {
            this.activeRooms.filter(room => room !== accessCode);
        }
        this.updatePlayerList(accessCode);
    }

    getRoomCode(socket: Socket): string | null {
        for (const room of Object.keys(socket.rooms)) {
            if (room !== socket.id) {
                return room;
            }
        }
        return null;
    }

    private generateAccessCode(): string {
        let code: string;
        do {
            code = Math.ceil(Math.random() * MAX_ROOM_NUMBER).toString().padStart(MAX_ROOM_CHARACTERS, '0');
        } while (this.activeRooms.includes(code));
        return code;
    }

    async isAccessCodeValid(accessCode: string): Promise<boolean> {
        return /^[0-9]{4}$/.test(accessCode) && this.activeRooms.includes(accessCode);
    }

    async updatePlayerList(roomCode: string): Promise<void> {
        const updatedList = await this.playerService.getPlayerList(roomCode);
        this.io.to(roomCode).emit('updatePlayerList', updatedList);
    }

    handleAvatarSelected(socket: Socket, avatar: string, roomCode: string): void {
       this.playerService.selectAvatar(socket, avatar, roomCode) ? this.io.to(roomCode).emit('updatedAvatarList', ) : this.io.to(roomCode).emit('');
    }

    lockGame(): void {
        // Emit game locked event to all clients
        this.io.emit('gameLocked');
    }
}