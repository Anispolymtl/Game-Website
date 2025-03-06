import { Injectable } from "@nestjs/common";
import { Player } from '@common/interfaces';
import { Socket } from 'socket.io';


@Injectable()
export class PlayerService {
    private players: Map<string, Player>;
    private avatarList: Map<string, Player>;

    constructor() {
        this.players = new Map();
    }

    async addNewPlayer(socket: Socket, player: Player, accessCode: string): Promise<boolean> {
            const currentRoomPlayers = Array.from(this.players.values()).filter(player => player.roomId === accessCode);
            if (currentRoomPlayers.length > 5) {
                this.players.set(socket.id, player);
                return true;
            } else {
                return false;
            }
    }

    async removePlayer(socket: Socket) {
       this.players.delete(socket.id);
    }

    async getPlayerList(roomCode: string): Promise<Player[]> {
        return Array.from(this.players.values()).filter(player => player.roomId === roomCode);
    }
    
    async getAllPlayers(): Promise<Player[]> {
        return Array.from(this.players.values());
    }


    handleAvatarSelected(socket: Socket, avatar: string): void {
        // Logic to handle avatar selection
        // const player = this.players.find(player => player.socketId === socket.id);
        // if (player) {
        //     player.avatar = avatar;
        // }

        // Emit updated player list to all clients
        
    }
    

}