import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { MAX_ROOM_CHARACTERS, MAX_ROOM_NUMBER } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
import { Server, Socket } from 'socket.io';

@Injectable()
export class ConnectionService {
    constructor(
        private readonly playerService: PlayerService,
        private readonly roomService: RoomStateService,
        private readonly gameplayService: GameplayService,
    ) {}

    createRoom(socket: Socket): string {
        const roomId = this.generateAccessCode();
        socket.join(roomId);
        return roomId;
    }

    joinRoom(socket: Socket, roomId: string | null): JoinRoomResponse {
        if (!this.isAccessCodeValid(roomId)) {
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
        return { success: true, roomId, error: '' };
    }

    handleDisconnect(socket: Socket, server: Server): boolean {
        const roomId = socket.data.roomId;

        if (!roomId) return false;

        if (!this.isAccessCodeValid(roomId)) return false;

        if (!this.roomService.getRoomInfo(roomId).isStarted) {
            return this.preStartLeaveRoom(socket, roomId, server);
        } else {
            return this.gameplayService.handleDisconnect(socket, roomId, server);
        }
    }

    private preStartLeaveRoom(socket: Socket, roomId: string, server: Server): boolean {
        const isOrganizer = this.playerService.isPlayerOrganizer(roomId, socket.id);
        const isPlayerRemoved = this.playerService.removePlayer(socket);

        this.roomService.deleteRoomCheck(roomId);

        if (isPlayerRemoved) {
            socket.leave(roomId);
            socket.data.roomId = null;

            const roomInfo = this.roomService.getRoomInfo(roomId);

            if (isOrganizer) {
                server.to(roomId).emit(SocketEvent.PlayerRemoved, 'allPlayers');
            } else if (roomInfo) {
                server.to(roomId).emit(SocketEvent.UpdatePlayersList, roomInfo.getPlayerList());
                // if (roomInfo.playerCount < MIN_ROOM_PLAYERS) roomInfo.isLocked = false;
            }
        }

        return isPlayerRemoved;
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
