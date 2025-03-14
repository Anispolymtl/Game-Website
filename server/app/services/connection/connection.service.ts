// import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { MAX_ROOM_CHARACTERS, MAX_ROOM_NUMBER } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';

@Injectable()
export class ConnectionService {
    private activeRooms: string[];

    constructor(private readonly playerService: PlayerService) {
        this.activeRooms = ['1234']; 
    }

    joinRoom(socket: Socket, roomId: string | null): JoinRoomResponse {
        let newRoom = false;
        if (!roomId) {
            roomId = this.generateAccessCode();
            newRoom = true;
        } else if (!this.isAccessCodeValid(roomId)) {
            return {
                success: false, roomId: '',
                error: `La salle ${roomId} que vous essayer de joindre n'existe pas. Veuillez réessayer.`
            };
        } else if (this.playerService.isRoomFull(roomId)) {
            return {
                success: false, roomId: '',
                error: `La salle ${roomId} que vous essayer de joindre est pleine. Veuillez réessayer ou choisir une autre salle.`
            };
        } else if (this.playerService.isRoomLocked(roomId)) {
            return {
                success: false, roomId: '',
                error: `La salle ${roomId} que vous essayer de joindre est barré. Veuillez choisir une autre salle.`
            };
        }

        socket.join(roomId);

        if (newRoom) {
            this.activeRooms.push(roomId);
        }
        return { success: true, roomId, error: '' };
    }

    leaveRoom(socket: Socket, roomId: string): boolean {
        // console.log('LeaveRoom RoomId: ', roomId);
        if(!roomId) {
            // console.log('LeaveRoom RoomId: returning null');
            return null;
        }

        if (!this.isAccessCodeValid(roomId)) {
            throw Error('leaveRoom: Invalid code given');
        }
        
        const playerIsRemoved = this.playerService.removePlayer(socket);
        const isLastPlayer = this.playerService.isRoomEmpty(roomId);

        // console.log('LeaveRoom: isLastPlayer', isLastPlayer);

        if(isLastPlayer) {
            const updatedActiveRooms = this.activeRooms.filter((room) => room !== roomId);
            // console.log('LeaveRoom: updatedActiveRooms', updatedActiveRooms);
            this.activeRooms = updatedActiveRooms;
        }

        if (playerIsRemoved) {
            socket.leave(roomId);
            socket.data.roomId = null;
            return true;
        }
        return false;
    }

    lockGame(): void {
        // Emit game locked event to all clients
        // this.io.emit('gameLocked');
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


}
