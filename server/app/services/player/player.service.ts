import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { EMPTY_PLAYER } from '@common/constants';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';


@Injectable()
export class PlayerService {
    constructor(private readonly roomService: RoomStateService) {}

    addNewPlayer(socket: Socket, player: Player, roomId: string): void {
        if (this.roomService.isPlayerInRoom(roomId, socket.id)) return;

        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (roomInfo) {
            const updatedPlayer: Player = { ...player, id: socket.id, roomId, isOrganizer: socket.data.isAdmin };
            roomInfo.setPlayer(socket.id, updatedPlayer);
        }
    }

    isPlayerOrganizer(roomId: string, playerId: string): boolean {
        if (!playerId) return false;

        return this.roomService.getPlayer(playerId, roomId).isOrganizer;
    }

    removePlayer(socket: Socket): boolean {
        const roomId = socket.data.roomId;
        const roomInfo = this.roomService.getRoomInfo(socket.data.roomId);
        const playerRemoved = roomInfo.removePlayer(socket.id);

        if (playerRemoved && roomInfo.playerCount === 0) {
            this.roomService.deleteRoom(roomId);
        }
        return playerRemoved;
    }

    roomAutoLock(roomId: string): boolean {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        if (!roomInfo) return null;

        return roomInfo.isFull() ? (roomInfo.isLocked = true, true) : false;
    }

    toggleRoomLock(roomId: string): boolean {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        if (!roomInfo) return null;
        if (this.roomAutoLock(roomId)) return true;

        roomInfo.isLocked = !roomInfo.isLocked;
        return roomInfo.isLocked;
    }

    getPlayer(playerId: string, roomId: string): Player {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        return roomInfo ? roomInfo.getPlayer(playerId) : EMPTY_PLAYER;
    }

    validatePlayerInfo(currentPlayer: Player): JoinRoomResponse {
        const roomInfo = this.roomService.getRoomInfo(currentPlayer.roomId);
        if (!roomInfo) {
            return {
                success: false, roomId: currentPlayer.roomId,
                error: `La salle ${currentPlayer.roomId} n'existe plus. Veuillez vous reconnecter.`
            };
        }
        if (roomInfo.isLocked && roomInfo.playerCount !== roomInfo.maxPlayers) {
            return {
                success: false, roomId: currentPlayer.roomId,
                error: `La salle ${currentPlayer.roomId} a été vérouillée. Veuillez réessayer ou retourner au menu.`
            };
        }
        const isNameTaken = roomInfo.getPlayerList()
            .some((p) => p.name.toLowerCase() === currentPlayer.name.toLowerCase() && p.id !== currentPlayer.id);

        if (isNameTaken) {
            return this.assignNewName(roomInfo, currentPlayer, isNameTaken);
        } else {
            const playerReady = { ...currentPlayer, isReady: true };
            this.updatePlayer(playerReady, currentPlayer.id, currentPlayer.roomId);
            return { success: true, roomId: currentPlayer.roomId, error: '' };
        }
    }

    async handleAvatarSelected(socket: Socket, player: Player): Promise<boolean> {
        const roomInfo = this.roomService.getRoomInfo(player.roomId);
        if (!roomInfo) return false;

        const currentPlayer = roomInfo.getPlayer(socket.id);
        if (!currentPlayer) return false;

        const avatarCurrentlyUsed = roomInfo.getPlayerList()
            .some((otherPlayer) => otherPlayer.id !== socket.id && otherPlayer.avatar === player.avatar);
        if (avatarCurrentlyUsed) return true;

        currentPlayer.avatar = player.avatar;
        return false;
    }

    private updatePlayer(playerUpdate: Partial<Player>, playerId: string, roomId: string): Player {
        const roomInfo = this.roomService.getRoomInfo(roomId);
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

    private assignNewName(roomInfo: RoomInfo, currentPlayer: Player, nameTaken: boolean): JoinRoomResponse {
        let count = 2;
        let newPlayerName = currentPlayer.name + '-' + count;
        let isNameTaken = nameTaken;

        while (isNameTaken) {
            isNameTaken = roomInfo.getPlayerList()
                .some((p) => p.name.toLowerCase() === newPlayerName.toLowerCase() && p.id !== currentPlayer.id);
            if (isNameTaken) {
                newPlayerName = currentPlayer.name + '-' + ++count;
            }
        }

        this.updatePlayer({ ...currentPlayer, name: newPlayerName, isReady: true }, currentPlayer.id, currentPlayer.roomId);
        return {
            success: true, roomId: currentPlayer.roomId,
            error: `La salle ${currentPlayer.roomId} contient déja ce nom. Votre nom sera ${newPlayerName}.`
        };
    }
}