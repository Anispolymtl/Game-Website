import { emptyPlayer, MIN_ROOM_PLAYERS } from '@common/constants';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { RoomStateService } from '../room-state/room-state.service';


@Injectable()
export class PlayerService {
    constructor(private readonly roomService: RoomStateService) {}

    // CHANGE THIS LOGIC
    addNewPlayer(socket: Socket, player: Player, roomId: string, server: Server): void {
        if (this.roomService.isPlayerInRoom(roomId, socket.id)) {
            return;
        }

        const roomInfo = this.roomService.getRoomInfo(roomId);

        const updatedPlayer: Player = { ...player, id: socket.id, roomId };

        if (roomInfo) {
            roomInfo.setPlayer(socket.id, updatedPlayer);
        } else {
            const organizerPlayer: Player = { ...updatedPlayer, isOrganizer: true };

            this.roomService.createRoom('67ce5c6fc16e69779823d0f9', server, roomId);
            roomInfo.setPlayer(socket.id, organizerPlayer);
        }
    }

    // NEVER USED

    isPlayerOrganizer(roomId: string, playerId: string): boolean {
        if (!playerId) return false;

        return this.roomService.getPlayer(playerId, roomId).isOrganizer;
    }

    removePlayer(socket: Socket): boolean {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(socket.data.roomId);

        const playerRemoved = roomInfo.removePlayer(socket.id);

        if (playerRemoved && roomInfo.playerCount === 0) this.roomService.deleteRoom(roomId);

        return playerRemoved;
    }

    // NEVER USED

    // replacePlayer(player: Player): void {
    //     const roomInfo = this.roomService.getRoomInfo(player.roomId);
    //     if (!roomInfo) {
    //         return;
    //     }
    //     roomInfo.players = roomInfo.players.filter((players) => players.id !== player.id);
    //     roomInfo.players.push(player);
    //     this.currentRooms.set(player.roomId, roomInfo);
    // }

    updatePlayer(playerUpdate: Partial<Player>, playerId: string, roomId: string): Player {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        // SEE THIS AGAIN
        if (!roomInfo) return null;

        const playerData = roomInfo.getPlayerData(playerId);

        if (!playerData) return null;

        const updatedPlayer = {
            ...playerData.player,
            ...playerUpdate,
        };

        playerData.player = updatedPlayer;

        return updatedPlayer;
    }

    roomAutoLock(roomId: string): boolean {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (!roomInfo) return null;

        if (roomInfo.isFull()) roomInfo.isLocked = true;

        return roomInfo.isLocked;
    }

    // a transféré/modifier dans roomStateService
    toggleRoomLock(roomId: string): boolean {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (!roomInfo) return null;

        if (roomInfo.playerCount >= MIN_ROOM_PLAYERS) roomInfo.isLocked = !roomInfo.isLocked;

        return roomInfo.isLocked;
    }

    getPlayer(playerId: string, roomId: string): Player {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        return roomInfo ? roomInfo.getPlayer(playerId) : emptyPlayer;
    }

    validatePlayerInfo(currentPlayer: Player): JoinRoomResponse {
        const roomInfo = this.roomService.getRoomInfo(currentPlayer.roomId);
        if (!roomInfo) {
            return {
                success: false, roomId: currentPlayer.roomId,
                error: `La salle ${currentPlayer.roomId} n'existe plus. Veuillez vous reconnecter.`
            };
        }

        if (roomInfo.isLocked && roomInfo.hasMinPlayers()) {
            return {
                success: false, roomId: currentPlayer.roomId,
                error: `La salle ${currentPlayer.roomId} a été vérouillée. Veuillez réessayer ou retourner au menu.`
            };
        }

        let isNameTaken = roomInfo.getPlayerList().some((p) => p.name.toLowerCase() === currentPlayer.name.toLowerCase() && p.id !== currentPlayer.id);

        if (isNameTaken) {
            let count = 2;
            let newPlayerName = currentPlayer.name + '-' + count;

            while (isNameTaken) {
                isNameTaken = roomInfo.getPlayerList().some((p) => p.name.toLowerCase() === newPlayerName.toLowerCase() && p.id !== currentPlayer.id);
                if (isNameTaken) {
                    newPlayerName = currentPlayer.name + '-' + ++count;
                }
            }

            this.updatePlayer({ ...currentPlayer, name: newPlayerName, isReady: true }, currentPlayer.id, currentPlayer.roomId);
            return {
                success: true, roomId: currentPlayer.roomId,
                error: `La salle ${currentPlayer.roomId} contient déja ce nom. Votre nom sera ${newPlayerName}.`
            };
        } else {
            const playerReady = { ...currentPlayer, isReady: true };
            this.updatePlayer(playerReady, currentPlayer.id, currentPlayer.roomId);
            return { success: true, roomId: currentPlayer.roomId, error: '' };
        }
    }

    // Review this
    async handleAvatarSelected(socket: Socket, player: Player): Promise<boolean> {
        const roomInfo = this.roomService.getRoomInfo(player.roomId);
        if (!roomInfo) return false;

        const currentPlayer = roomInfo.getPlayer(socket.id);
        if (!currentPlayer) return false;

        const avatarCurrentlyUsed = roomInfo.getPlayerList().some((otherPlayer) => otherPlayer.id !== socket.id && otherPlayer.avatar === player.avatar);

        if (avatarCurrentlyUsed) return true;

        currentPlayer.avatar = player.avatar;
        return false;
    }
}