import { IsPlayerOrganizer } from '@app-server/constants/interfaces';
import { emptyPlayer, ItemType, MAX_ROOM_PLAYERS, TileType } from '@common/constants';
import { JoinRoomResponse, Player, RoomInfo } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';


@Injectable()
export class PlayerService {
    private currentRooms: Map<string, RoomInfo>;

    constructor() {
        this.currentRooms = new Map();
    }

    addNewPlayer(socket: Socket, player: Player, roomId: string): void {
        // console.log('Adding new player: begin ');
        if (this.isAlreadyInRoom(socket, roomId)) {
            return;
        }
        // console.log('Adding new player: after isAlreadyInRoom ');

        const updatedPlayer: Player = { ...player, id: socket.id, roomId };

        if (this.currentRooms.has(roomId)) {
            //  console.log('Adding new player: currentroom has room');
            const roomInfo = this.currentRooms.get(roomId);
            roomInfo.players.push(updatedPlayer);
            this.currentRooms.set(roomId, roomInfo);
        } else {
            //  console.log('Adding new player: currentroom doesnt have room');
            const organizerPlayer: Player = { ...updatedPlayer, isOrganizer: true };
            // console.log(organizerPlayer);
            const newEmptyBoard = Array.from({ length: 10 }, () =>
                Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }))
            );

            const newRoomInfo: RoomInfo = {
                board: newEmptyBoard,
                players: [organizerPlayer],
                boardSize: 'SMALL',
                isLocked: false,
            };
            this.currentRooms.set(roomId, newRoomInfo);
            // console.log('Adding new player: after setting the new room', this.currentRooms);
        }
    }

    isRoomFull(roomId: string): boolean {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return false;
        }

        return roomInfo.players.length >= MAX_ROOM_PLAYERS;
    }

    isRoomEmpty(roomId: string): boolean {
        return !this.currentRooms.has(roomId);
    }

    isAlreadyInRoom(socket: Socket, roomId: string): boolean {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return false;
        }

        return roomInfo ? roomInfo.players.some((player) => player.id === socket.id) : false;
    }

    isPlayerTheOrganizer(playerId: string): boolean {
        if(!playerId) {
            return false;
        }

        let player: Player = emptyPlayer;

        for (const roomInfo of this.currentRooms.values()) {
            const foundPlayer = roomInfo.players.find((player) => player.id === playerId);
            if (foundPlayer) {
                player = foundPlayer;
                break;
            }
        }
        return player.isOrganizer;
    }

    removePlayer(socket: Socket): boolean {
        let playerRemoved = false;

        for (const [roomCode, roomInfo] of this.currentRooms.entries()) {
            const initialLength = roomInfo.players.length;
            roomInfo.players = roomInfo.players.filter((player) => player.id !== socket.id);

            if (roomInfo.players.length < initialLength) {
                playerRemoved = true;

                if (roomInfo.players.length === 0) {
                    console.log("Deleting room:", roomCode);
                    this.currentRooms.delete(roomCode);
                } else {
                    console.log("Updating room after removing player:", roomCode);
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
            roomInfo.players = roomInfo.players.filter((players) => players.id !== player.id);
            roomInfo.players.push(player);
            this.currentRooms.set(player.roomId, roomInfo);
        }
    }

    updatePlayer(playerUpdate: Partial<Player>, playerId: string, roomId: string): Player {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return null;
        }

        const playerIndex = roomInfo.players.findIndex((p) => p.id === playerId);

        if (playerIndex === -1) {
            return null;
        }

        const updatedPlayer = {
            ...roomInfo.players[playerIndex],
            ...playerUpdate
        };

        roomInfo.players[playerIndex] = updatedPlayer;
        this.currentRooms.set(roomId, roomInfo);
        // console.log('Updated player: ', updatedPlayer);

        return updatedPlayer;
    }

    // a transféré dans roomStateService
    isRoomLocked(roomId: string): boolean {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return false;
        }
        return roomInfo.isLocked;
    }
    // a transféré/modifier dans roomStateService
    toggleRoomLock(roomId: string): boolean {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo || this.isRoomFull(roomId)) {
            return true;
        }

        roomInfo.isLocked = !roomInfo.isLocked;
        this.currentRooms.set(roomId, roomInfo);

        return roomInfo.isLocked;
    }

    getPlayer(playerId: string, roomId: string): Player {
        const roomInfo = this.currentRooms.get(roomId);
        return roomInfo ? roomInfo.players.find((p) => p.id === playerId) : emptyPlayer;
    }

    getPlayerList(roomId: string): Player[] {
        const roomInfo = this.currentRooms.get(roomId);
        if (!roomInfo) {
            return [];
        }
        return roomInfo.players;
    }

    isNameTaken(currentPlayer: Player): JoinRoomResponse {
        const roomInfo = this.currentRooms.get(currentPlayer.roomId);
        if (!roomInfo) {
            return {
                success: false, roomId: currentPlayer.roomId,
                error: `La salle ${currentPlayer.roomId} n'existe plus. Veuillez vous reconnecter.`
            };
        }

        let isNameTaken = roomInfo.players.some((p) => p.name.toLowerCase() === currentPlayer.name.toLowerCase() && p.id !== currentPlayer.id);
        // console.log('IsNameTaken: ', player);

        if (isNameTaken) {
            let count = 2;
            let newPlayerName = currentPlayer.name + '-' + count;

            while (isNameTaken) {
                isNameTaken = roomInfo.players.some((p) => p.name.toLowerCase() === newPlayerName.toLowerCase() && p.id !== currentPlayer.id);
                if (isNameTaken) {
                    newPlayerName = currentPlayer.name + '-' + ++count;
                }
            }

            this.updatePlayer({ name: newPlayerName, isReady: true }, currentPlayer.id, currentPlayer.roomId);
            return {
                success: false, roomId: currentPlayer.roomId,
                error: `La salle ${currentPlayer.roomId} contient déja ce nom. Votre nom sera ${newPlayerName}.`
            };
        } else {
            const playerReady = { ...currentPlayer, isReady: true };
            this.updatePlayer(playerReady, currentPlayer.id, currentPlayer.roomId);
            return { success: true, roomId: currentPlayer.roomId, error: '' };
        }
    }

    async handleAvatarSelected(socket: Socket, player: Player): Promise<boolean> {
        const roomInfo = this.currentRooms.get(player.roomId);
        if (!roomInfo) {
            return false;
        }
        const currentPlayer = roomInfo.players.find((players) => players.id === socket.id);
        if (!currentPlayer) {
            return false;
        }
        const avatarCurrentlyUsed = roomInfo.players.some((players) => players.id !== socket.id && players.avatar === player.avatar);
        // console.log('AvatarCurrentlyUsed PlayerService: ', avatarCurrentlyUsed);
        if (avatarCurrentlyUsed) {
            return true;
        }
        currentPlayer.avatar = player.avatar;
        this.currentRooms.set(player.roomId, roomInfo);
        return false;
    }
}