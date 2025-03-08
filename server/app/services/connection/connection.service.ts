import { MAX_ROOM_CHARACTERS, MAX_ROOM_NUMBER } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';
import { PlayerService } from '../player/player.service';

@Injectable()
export class ConnectionService {
    private activeRooms: string[];

    constructor(private readonly playerService: PlayerService) {
        this.activeRooms = ["1234", "5678"];

    }

    joinRoom(socket: Socket, accessCode: string | null): JoinRoomResponse {
        let newRoom = false;

        if (!accessCode) {
            accessCode = this.generateAccessCode();
            newRoom = true;
        } else if (!this.isAccessCodeValid(accessCode)) {
            return { success: false, roomCode: '', error: `La salle ${accessCode} que vous essayer de joindre n\'existe pas. Veuillez réessayer.` };
        } else if (this.playerService.isRoomFull(accessCode)) {
            return { success: false, roomCode: '', error: `La salle ${accessCode} que vous essayer de joindre est pleine. Veuillez réessayer ou choisir une autre salle.` };
        }

        socket.join(accessCode);

        if (newRoom) {
            this.activeRooms.push(accessCode);
        }
        return { success: true, roomCode: accessCode, error: '' };
    }

    // doit ajouter logique de si la room est vide, retirer de activeRooms.
    async leaveRoom(socket: Socket, accessCode: string): Promise<void> {
        if (!this.isAccessCodeValid(accessCode)) {
            throw Error('Invalid code given');
        }

        socket.leave(accessCode);
        const remainingPlayers = await this.playerService.removePlayer(socket);
        if (remainingPlayers === 0) {
            this.activeRooms.filter(room => room !== accessCode);
        }
        //this.updatePlayerList(accessCode);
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

    private isAccessCodeValid(accessCode: string): boolean {
        return /^[0-9]{4}$/.test(accessCode) && this.activeRooms.includes(accessCode);
    }

    // async updatePlayerList(roomCode: string): Promise<void> {
    //     const updatedList = await this.playerService.getPlayerList(roomCode);
    //    // this.io.to(roomCode).emit(SocketEvent.updatedPlayers, updatedList);
    // }

    lockGame(): void {
        // Emit game locked event to all clients
        //this.io.emit('gameLocked');
    }
}