import { ItemType, TileType } from '@common/constants';
import { JoinRoomResponse, Player, RoomInfo } from '@common/interfaces';
import { Injectable } from "@nestjs/common";
import { Socket } from 'socket.io';


@Injectable()
export class PlayerService {
    private currentRooms: Map<string, RoomInfo>;

    constructor() {
        this.currentRooms = new Map();
    }

    addNewPlayer(socket: Socket, player: Player, roomId: string): void {
        // console.log('Adding new player: begin ');
        if (this.isAlreadyInRoom(roomId, socket)) {
            return;
        }
        //console.log('Adding new player: after isAlreadyInRoom ');

        const updatedPlayer: Player = { ...player, id: socket.id, roomId: roomId };

        if (this.currentRooms.has(roomId)) {
            //  console.log('Adding new player: currentroom has room');
            const roomInfo = this.currentRooms.get(roomId);
            roomInfo.players.push(updatedPlayer);
            this.currentRooms.set(roomId, roomInfo);
        } else {
            //  console.log('Adding new player: currentroom doesnt have room');
            const newEmptyBoard = Array.from({ length: 10 }, () =>
                Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }))
            );

            const newRoomInfo: RoomInfo = {
                board: newEmptyBoard,
                players: [updatedPlayer],
                boardSize: 'SMALL',
            }
            this.currentRooms.set(roomId, newRoomInfo);
            // console.log('Adding new player: after setting the new room', this.currentRooms);
        }
    }

    isRoomFull(roomId: string): boolean {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return false;
        }

        return roomInfo.players.length > 5;
    }

    isAlreadyInRoom(roomId: string, socket: Socket): boolean {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return false;
        }

        return roomInfo ? roomInfo.players.some(player => player.id === socket.id) : false;
    }

    removePlayer(socket: Socket): boolean {
        let playerRemoved = false;

        for (const [roomCode, roomInfo] of this.currentRooms.entries()) {
            const initialLength = roomInfo.players.length;
            roomInfo.players = roomInfo.players.filter(player => player.id !== socket.id);

            if (roomInfo.players.length < initialLength) {
                playerRemoved = true;

                if (roomInfo.players.length === 0) {
                    this.currentRooms.delete(roomCode);
                } else {
                    this.currentRooms.set(roomCode, roomInfo);
                }
                break;
            }
        }
        return playerRemoved;
    }

    replacePlayer(player: Player): void {
        const roomInfo = this.currentRooms.get(player.roomId);
        if (roomInfo) {
            roomInfo.players = roomInfo.players.filter(players => players.id !== player.id);
            roomInfo.players.push(player);
            this.currentRooms.set(player.roomId, roomInfo);
        }
    }

    updatePlayer(playerUpdate: Partial<Player>, socket: Socket, roomId: string): Player {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return null;
        }

        const playerIndex = roomInfo.players.findIndex(p => p.id === socket.id);

        if (playerIndex === -1) {
            return null;
        }

        const updatedPlayer = {
            ...roomInfo.players[playerIndex],
            ...playerUpdate
        };

        roomInfo.players[playerIndex] = updatedPlayer;
        this.currentRooms.set(roomId, roomInfo);

        return updatedPlayer;
    }

    getPlayerList(roomId: string): Player[] {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return [];
        }
        return roomInfo.players;
    }

    isNameTaken(player: Player): JoinRoomResponse {
        const roomInfo = this.currentRooms.get(player.roomId);
        if (!roomInfo) {
            console.log('IsNameTaken: NOT roomInfo');
            return { success: false, roomCode: player.roomId, error: `La salle ${player.roomId} n\'existe plus. Veuillez vous reconnecter.` }
        }
        const isNameTaken = roomInfo.players.some(p => p.name === player.name && p.id !== player.id);
        console.log('IsNameTaken: ', isNameTaken);
        if (isNameTaken) {
            // ajouter le suffix ici avec une boucle ou kkchose.
            return { success: false, roomCode: player.roomId, error: `La salle ${player.roomId} contient déja ce nom. Veuillez en choisir un autre.` }
        } else {
            return { success: true, roomCode: player.roomId, error: `` }
        }
    }

    async handleAvatarSelected(socket: Socket, player: Player): Promise<boolean> {
        const roomInfo = this.currentRooms.get(player.roomId);
        if (roomInfo) {
            const currentPlayer = roomInfo.players.find(players => players.id === socket.id);
            if (!currentPlayer) {
                return false;
            }
            const avatarCurrentlyUsed = roomInfo.players.some(players => players.id !== socket.id && players.avatar === player.avatar);
            //console.log('AvatarCurrentlyUsed PlayerService: ', avatarCurrentlyUsed);
            if (avatarCurrentlyUsed) {
                return true;
            }
            currentPlayer.avatar = player.avatar;
            this.currentRooms.set(player.roomId, roomInfo);
        }
        return false
    }
}