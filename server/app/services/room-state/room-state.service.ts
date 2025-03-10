import { RoomInfo } from '@app-server/classes/roomInfo';
import { IngameId } from '@app-server/constants/interfaces';
import { GameInfo, Player } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { GameInfoService } from '../game-info/game-info.service';

@Injectable()
export class RoomStateService {
    private roomInfos: Record<string, RoomInfo>;

    constructor(private readonly gameInfoService: GameInfoService) {
        this.roomInfos = {};
    }

    async createRoom(gameInfoId: string, roomId: string): Promise<void> {
        const gameInfo: GameInfo = await this.gameInfoService.getGameInfoById(gameInfoId);
        this.roomInfos[roomId] = new RoomInfo(gameInfo);
    }

    joinRoom(id: IngameId, player: Player): void {
        const roomInfo = this.getRoomInfo(id.room);
        if (roomInfo === undefined) {
            throw Error('Room does not exist');
        }

        if (roomInfo.maxPlayers <= roomInfo.playerCount) {
            throw Error('Room is full');
        }

        roomInfo.setPlayer(id.player, player);
    }

    getRoomInfo(roomId: string): RoomInfo | undefined {
        return this.roomInfos[roomId];
    }

    isRoom(roomId: string): boolean {
        return this.getRoomInfo(roomId) !== undefined;
    }
}
