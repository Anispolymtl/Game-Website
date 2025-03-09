import { RoomInfo } from '@app-server/constants/interfaces';
import { GameInfo, Player } from '@common/interfaces';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RoomStateService {
    private roomInfos: Record<string, RoomInfo>;

    constructor() {
        this.roomInfos = {};
    }

    createRoom(gameInfo: GameInfo, roomId: string) {
        this.roomInfos[roomId] = {
            board: gameInfo.board,
            boardSize: gameInfo.size,
            players: {},
        }
    }
}
