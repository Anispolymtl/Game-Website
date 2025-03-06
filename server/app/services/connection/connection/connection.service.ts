import { MAX_ROOM_CHARACTERS, MAX_ROOM_NUMBER } from '@common/constants';
import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';

@Injectable()
export class ConnectionService {
    private activeRooms: string[];
    private players: any[];
    private io: Socket; // Add this line

    constructor() {
        this.activeRooms = ["1234", "5678"];
        this.players = [];
    }

    async joinRoom(socket: Socket, accessCode: string | null): Promise<string> {
        console.log('Received joinRoom event with parameters:');
        console.log('  - accessCode:', accessCode);

        if (accessCode && !this.isAccessCodeValid(accessCode)) {
            throw Error('Invalid code given');
        }

        console.log('After validation:', accessCode);

        accessCode = accessCode ?? this.generateAccessCode();
        socket.join(accessCode);
        this.activeRooms.push(accessCode);

        return accessCode;
    }

    leaveRoom(socket: Socket, accessCode: string): void {
        if (!this.isAccessCodeValid(accessCode)) {
            throw Error('Invalid code given');
        }

        socket.leave(accessCode);
        // Remove player from the room
        this.players = this.players.filter(player => player.socketId !== socket.id);
        this.updatePlayerList();
    }

    getRoomCode(socket: Socket): string | null {
        for (const room of Object.keys(socket.rooms)) {
            if (room !== socket.id) {
                return room;
            }
        }
        return null;
    }

    getPlayerList(roomCode: string): any[] {
        return this.players.filter(player => player.roomCode === roomCode);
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

    handleAvatarSelected(socket: Socket, avatar: string): void {
        // Logic to handle avatar selection
        const player = this.players.find(player => player.socketId === socket.id);
        if (player) {
            player.avatar = avatar;
        }
        // Emit updated player list to all clients
        this.updatePlayerList();
    }

    updatePlayerList(): void {
        // Emit the updated player list to all clients
        this.io.emit('updatePlayerList', this.players);
    }

    lockGame(): void {
        // Emit game locked event to all clients
        this.io.emit('gameLocked');
    }
}