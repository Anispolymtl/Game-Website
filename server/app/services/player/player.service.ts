import { Injectable } from "@nestjs/common";
import { Player } from '@common/interfaces';
import { Socket } from 'socket.io';


@Injectable()
export class PlayerService {
    private players: Map<string, Player>;

    constructor() {
        this.players = new Map();
    }

    async addNewPlayer(socket: Socket, player: Player, accessCode: string): Promise<void> {
        this.players.set(socket.id, { ...player, id: socket.id, roomId: accessCode });
    }

    async isRoomFull(accessCode: string): Promise<boolean> {
        const currentRoomPlayers = Array.from(this.players.values()).filter(player => player.roomId === accessCode);
        console.log(currentRoomPlayers.length);

        return currentRoomPlayers.length > 5;
    }

    async isAlreadyInRoom(accessCode: string, socket: Socket): Promise<boolean> {
        const currentRoomPlayers = Array.from(this.players.values()).filter(player => player.roomId === accessCode);
        currentRoomPlayers.filter(player => player.id === socket.id);

        return currentRoomPlayers.length > 0;
    }

    async removePlayer(socket: Socket): Promise<number>  {
       this.players.delete(socket.id);

       return Array.from(this.players.values()).length;
      
    }

    async replacePlayer(player: Player): Promise<void> {
        this.players.set(player.id, player);
    }

    async updatePlayer(player: Partial<Player>): Promise<Player> | undefined {
        const updatedPlayer = this.players.get(player.id);
        if(!updatedPlayer) return undefined;

        Object.assign(updatedPlayer.id, updatedPlayer);

        return updatedPlayer;
    }

    async getPlayerList(roomCode: string): Promise<Player[]> {
        return Array.from(this.players.values()).filter(player => player.roomId === roomCode);
    }
    
    async getAllPlayers(): Promise<Player[]> {
        return Array.from(this.players.values());
    }


    async selectAvatar(socket: Socket, avatar: string, roomCode: string): Promise<boolean>{
        const player = this.players.get(socket.id);
        if (player) {
            const currentPlayers = Array.from(this.players.values()).filter(player => player.roomId === roomCode);
            currentPlayers.filter(player => player.avatar === avatar);
            if(!currentPlayers) {
                player.avatar = avatar;
                return true;
            } else {
                return false;
            }
        } 
    }


}