// import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { MAX_ROOM_CHARACTERS, MAX_ROOM_NUMBER } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { RoomStateService } from '../room-state/room-state.service';

@Injectable()
export class ConnectionService {
    constructor(
        private readonly playerService: PlayerService,
        private readonly roomService: RoomStateService,
    ) {}

    joinRoom(socket: Socket, roomId: string | null, server: Server): JoinRoomResponse {
        let newRoom = false;
        if (!roomId) {
            roomId = this.generateAccessCode();
            newRoom = true;
        } else if (!this.isAccessCodeValid(roomId)) {
            return {
                success: false, roomId: '',
                error: `La salle ${roomId} que vous essayer de joindre n'existe pas. Veuillez réessayer.`
            };
        } else if (this.roomService.isRoomFull(roomId)) {
            return {
                success: false, roomId: '',
                error: `La salle ${roomId} que vous essayer de joindre est pleine. Veuillez réessayer ou choisir une autre salle.`
            };
        } else if (this.roomService.isRoomLocked(roomId)) {
            return {
                success: false, roomId: '',
                error: `La salle ${roomId} que vous essayer de joindre est barré. Veuillez choisir une autre salle.`
            };
        }

        socket.join(roomId);

        if (newRoom) {
            this.roomService.createRoom('67ce5c6fc16e69779823d0f9', server, roomId);
        }
        return { success: true, roomId, error: '' };
    }

    leaveRoom(socket: Socket, roomId: string): boolean {
        // console.log('LeaveRoom RoomId: ', roomId);
        if (!roomId) {
            // console.log('LeaveRoom RoomId: returning null');
            return null;
        }

        if (!this.isAccessCodeValid(roomId)) {
            throw Error('leaveRoom: Invalid code given');
        }

        const isPlayerRemoved = this.playerService.removePlayer(socket);
        const isLastPlayer = this.roomService.isRoomEmpty(roomId);

        // console.log('LeaveRoom: isLastPlayer', isLastPlayer);

        if (isLastPlayer) {
            this.roomService.deleteRoom(roomId);
            // console.log('LeaveRoom: updatedActiveRooms', updatedActiveRooms);
        }

        // REVIEW IF RETURN TRUE AND FALSE IS NECESSARY HERE
        if (isPlayerRemoved) {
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
        } while (this.roomService.has(code));
        return code;
    }

    private isAccessCodeValid(accessCode: string): boolean {
        return /^[0-9]{4}$/.test(accessCode) && this.roomService.has(accessCode);
    }


}
