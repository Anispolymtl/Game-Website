import { GameBoardTile, PlayerCoords, PlayerData, RoomInfo } from '@app-server/constants/interfaces';
import { GameSizeConfig } from '@common/constants';
import { Coords, GameInfo, Player } from '@common/interfaces';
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
        if (this.getRoomInfo(roomId) === undefined) {
            throw Error('Room does not exist');
        }

        if (this.getRoomInfo(roomId).maxPlayers >= Object.keys(this.roomInfos[roomId].players).length) {
            throw Error('Room is full');
        }

        this.getRoomInfo(roomId).players[socketId] = { player };
    }

    getRoomInfo(roomId: string): RoomInfo | undefined {
        return this.roomInfos[roomId];
    }

    getBoardTile(roomId: string, coords: Coords): GameBoardTile {
        return this.getRoomInfo(roomId).board[coords.y][coords.x];
    }

    getPlayer(roomId: string, socketId: string): Player {
        return this.getPlayerData(roomId, socketId).player;
    }

    getPlayerAttributes(roomId: string, socketId: string) {
        return this.getPlayer(roomId, socketId).attributes;
    }

    getPlayerCoords(roomId: string, socketId: string): PlayerCoords {
        return this.getPlayerData(roomId, socketId).coords;
    }

    isRoom(roomId: string): boolean {
        return this.getRoomInfo(roomId) !== undefined;
    }

    private getPlayerData(roomId: string, socketId: string): PlayerData {
        return this.getRoomInfo(roomId).players[socketId];
    }
}
