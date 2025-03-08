import { Player } from '@common/interfaces';
import { Injectable } from "@nestjs/common";
import { Socket } from 'socket.io';


@Injectable()
export class PlayerService {
    private players: Map<string, Player>;

    constructor() {
        this.players = new Map();
    }

    addNewPlayer(socket: Socket, player: Player, accessCode: string): void {
        if (this.isAlreadyInRoom(accessCode, socket)) {
            return;
        }
        this.players.set(socket.id, { ...player, id: socket.id, roomId: accessCode });
    }

    isRoomFull(accessCode: string): boolean {
        const currentRoomPlayers = Array.from(this.players.values()).filter(player => player.roomId === accessCode);
        console.log(currentRoomPlayers.length);

        return currentRoomPlayers.length > 5;
    }

    isAlreadyInRoom(accessCode: string, socket: Socket): boolean {
        const currentRoomPlayers = Array.from(this.players.values()).filter(player => player.roomId === accessCode && player.id === socket.id);

        return currentRoomPlayers.length > 0;
    }

    async removePlayer(socket: Socket): Promise<number> {
        this.players.delete(socket.id);
        return Array.from(this.players.values()).length;

    }

    async replacePlayer(player: Player): Promise<void> {
        this.players.set(player.id, player);
    }

    async updatePlayer(player: Partial<Player>): Promise<Player> | undefined {
        const updatedPlayer = this.players.get(player.id);
        if (!updatedPlayer) return undefined;

        Object.assign(updatedPlayer.id, updatedPlayer);

        return updatedPlayer;
    }

    getPlayerList(roomId: string): Player[] {
        return Array.from(this.players.values()).filter(player => player.roomId === roomId);
    }

    async getAllPlayers(): Promise<Player[]> {
        return Array.from(this.players.values());
    }

    async handleAvatarSelected(socket: Socket, player: Player): Promise<boolean> {
        const currentPlayer = this.players.get(socket.id);
        if (currentPlayer) {
            const avatarCurrentlyUsed = Array.from(this.players.values()).filter(player => currentPlayer.roomId === player.roomId && currentPlayer.avatar === player.avatar);
            // console.log('HandleAvatar PlayerService: ' , avatarCurrentlyUsed);
            // console.log(!avatarCurrentlyUsed ? true : (currentPlayer.avatar = player.avatar, false));
            return !avatarCurrentlyUsed ? true : (currentPlayer.avatar = player.avatar, false);
        }
    }
}