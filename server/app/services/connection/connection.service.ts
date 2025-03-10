import { MAX_ROOM_CHARACTERS, MAX_ROOM_NUMBER } from '@common/constants';
import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';
import { GameInfoService } from '../game-info/game-info.service';
import { RoomStateService } from '../room-state/room-state.service';

@Injectable()
export class ConnectionService {
    private activeRooms: string[];

    constructor(private readonly gameInfoService: GameInfoService, private readonly roomService: RoomStateService) {
        this.activeRooms = [];
    }

    async createRoom(socket: Socket, gameInfoId: string) {
        const gameInfo = await this.gameInfoService.getGameInfoById(gameInfoId);
        const accessCode = this.joinRoom(socket, null);
        this.roomService.createRoom(gameInfo, accessCode);
    }

    joinRoom(socket: Socket, accessCode: string | null): string {
        if (!accessCode) {
            accessCode = this.generateAccessCode();
        } else if (!this.isAccessCodeValid(accessCode)) {
            throw Error('Invalid code given');
        }

        socket.join(accessCode);
        return accessCode;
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
