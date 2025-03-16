import { RoomInfo } from '@app-server/classes/roomInfo';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { GameInfo, Player, PlayerAttributes } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class RoomStateService {
    private roomInfos: Record<string, RoomInfo>;

    constructor(private readonly gameInfoService: GameInfoService) {
        this.roomInfos = {};
    }

    async createRoom(gameInfoId: string, server: Server, roomId: string): Promise<RoomInfo | undefined> {
        const gameInfo: GameInfo = await this.gameInfoService.getGameInfoById(gameInfoId);
        if (gameInfo) this.roomInfos[roomId] = new RoomInfo(gameInfo, server, roomId);
        return this.roomInfos[roomId];
    }

    // SEE IF NEED TO ADD MORE THAN THIS
    deleteRoomCheck(roomId: string): boolean {
        const roomInfo = this.getRoomInfo(roomId);
        let isDeleted = false;

        if (!roomInfo.isStarted && roomInfo.playerCount === 0) {
            this.deleteRoom(roomId);
            isDeleted = true;
        } else {
            const activePlayers = roomInfo.getActivePlayers();
            if (activePlayers.length <= 1) {
                this.deleteRoom(roomId);
                isDeleted = true;

                const activePlayer = activePlayers[0]
                if (activePlayer) {

                }
            }
        }

        return isDeleted;
    }

    deleteRoom(roomId): void {
        this.roomInfos[roomId].timer.shutDown();

        delete this.roomInfos[roomId];
    }

    joinRoom(roomId: string, socketId: string, player: Player): void {
        const roomInfo = this.getRoomInfo(roomId);
        if (roomInfo === undefined) {
            throw Error('Room does not exist');
        }

        if (roomInfo.maxPlayers <= roomInfo.playerCount) {
            throw Error('Room is full');
        }

        roomInfo.setPlayer(socketId, player);
    }

    getPlayerList(roomId: string): Player[] {
        const roomInfo = this.roomInfos[roomId];
        return roomInfo ? roomInfo.getPlayerList() : [];
    }


    getPlayer(socketId: string, roomId: string): Player {
        return this.getRoomInfo(roomId).getPlayer(socketId);
    }

    // REVER SOCKETID AND ROOMID
    getPlayerAttributes(socketId: string, roomId: string): PlayerAttributes {
        return this.getRoomInfo(roomId).getPlayerAttributes(socketId);
    }

    getRoomInfo(roomId: string): RoomInfo | undefined {
        return this.roomInfos[roomId];
    }

    has(roomId: string): boolean {
        return Boolean(this.getRoomInfo(roomId));
    }

    isRoomFull(roomId: string): boolean {
        const roomInfo = this.roomInfos[roomId];
        return Object.keys(roomInfo.players).length >= roomInfo.maxPlayers;
    }

    isRoomEmpty(roomId: string): boolean {
        const roomInfo = this.roomInfos[roomId];
        return roomInfo ? roomInfo.playerCount === 0 : true;
    }

    isRoomLocked(roomId: string): boolean {
        return this.roomInfos[roomId].isLocked;
    }

    isPlayerInRoom(roomId: string, socketId: string) {
        return Object.keys(this.roomInfos[roomId].players).some((playerId: string) => playerId === socketId);
    }
}
