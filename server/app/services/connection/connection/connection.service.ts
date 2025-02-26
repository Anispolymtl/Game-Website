import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';

@Injectable()
export class ConnectionService {
    private activeRooms: string[];

    constructor() {
        this.activeRooms = [];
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
            code = Math.ceil(Math.random() * 9999).toString().padStart(4, '0');
        } while (this.activeRooms.includes(code));
        return code;
    }

    private isAccessCodeValid(accessCode: string): boolean {
        return /^[0-9]{4}$/.test(accessCode) && this.activeRooms.includes(accessCode);
    }
}
