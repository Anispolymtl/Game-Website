import { RoomInfo } from '@app-server/classes/roomInfo';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { GameInfo, Player, PlayerAttributes } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { Server } from "socket.io";

@Injectable()
export class RoomStateService {
    private roomInfos: Record<string, RoomInfo>;

    constructor(private readonly gameInfoService: GameInfoService) {
        this.roomInfos = {};
    }

    async createRoom(gameInfoId: string, server: Server, roomId: string): Promise<RoomInfo> {
        const gameInfo: GameInfo = await this.gameInfoService.getGameInfoById(gameInfoId);
        this.roomInfos[roomId] = new RoomInfo(gameInfo, server, roomId);
        return this.roomInfos[roomId];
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

    getPlayer(socketId: string, roomId: string): Player {
        return this.getRoomInfo(roomId).getPlayer(socketId);
    }

    getPlayerAttributes(socketId: string, roomId: string): PlayerAttributes {
        return this.getRoomInfo(roomId).getPlayerAttributes(socketId);
    }

    getRoomInfo(roomId: string): RoomInfo | undefined {
        return this.roomInfos[roomId];
    }

    isRoom(roomId: string): boolean {
        return this.getRoomInfo(roomId) !== undefined;
    }
}
