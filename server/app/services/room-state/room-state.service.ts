import { RoomInfo } from '@app-server/constants/interfaces';
import { GameSizeConfig } from '@common/constants';
import { GameInfo, Player } from '@common/interfaces';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RoomStateService {
    private roomInfos: Record<string, RoomInfo>;

    constructor() {
        this.roomInfos = {};
    }

    createRoom(gameInfo: GameInfo, roomId: string): void {
        this.roomInfos[roomId] = {
            board: gameInfo.board,
            boardSize: gameInfo.size,
            maxPlayers: GameSizeConfig[gameInfo.size].maxPlayers,
            players: {},
        }
    }

    joinRoom(socketId: string, player: Player, roomId: string): void {
        if (this.roomInfos[roomId] === undefined) {
            throw Error('Room does not exist');
        }

        if (this.roomInfos[roomId].maxPlayers >= Object.keys(this.roomInfos[roomId].players).length) {
            throw Error('Room is full');
        }

        this.roomInfos[roomId].players[socketId] = { player };
    }
}
