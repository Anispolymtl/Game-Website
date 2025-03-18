import { RoomInfo } from '@app-server/classes/roomInfo';
import { GameEvents } from '@app-server/constants/game-events';
import { GameBoardTile, GameIds } from '@app-server/constants/interfaces';
import { CharacterMovementService } from '@app-server/services/character-movement/character-movement.service';
import { CombatService } from '@app-server/services/combat/combat.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { ItemType } from '@common/constants';
import { Coords, GameStartResponse, Log, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Server, Socket } from 'socket.io';

@Injectable()
export class GameplayService {
    constructor(
        private readonly roomService: RoomStateService,
        private readonly helper: HelperService,
        private readonly movementService: CharacterMovementService,
        private readonly combatService: CombatService,
    ) {}

    async setPlayer(player: Player, playerId: string, gameInfoId: string, server: Server, roomId: string): Promise<void> {
        const roomInfo = await this.roomService.createRoom(gameInfoId, server, roomId);

        roomInfo.players[playerId] = { player };
    }

    startGame(roomId: string): GameStartResponse {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        this.findTurnOrder(roomInfo);
        const avatarPos = this.selectStartingPos(roomInfo);

        const board = roomInfo.board.map((row) => row.map((tile) => {
            const newTile = { ...tile };
            delete newTile.playerId;
            return newTile;
        }));

        return { board, avatarPos, boardSize: roomInfo.boardSize, gameMode: roomInfo.gameMode };
    }

    doAction(roomId: string, playerId: string, coords: Coords): boolean {
        return this.movementService.doAction(roomId, playerId, coords);
    }

    movePlayer(roomId: string, playerId: string, coords: Coords): Coords[] {
        return this.movementService.movePlayer(roomId, playerId, coords);
    }

    processValidMoves(roomId: string, playerId: string, speed: number): void {
        this.movementService.processValidMoves(roomId, playerId, speed);
    }

    beginTurn(roomId: string): string {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.currentTurn = (roomInfo.currentTurn + 1) % roomInfo.turnOrder.length;

        let playerId = roomInfo.turnOrder[roomInfo.currentTurn];
        let player = roomInfo.getPlayer(playerId);

        while (!player.isActive) {
            roomInfo.currentTurn = (roomInfo.currentTurn + 1) % roomInfo.turnOrder.length;
            playerId = roomInfo.turnOrder[roomInfo.currentTurn];
            player = roomInfo.getPlayer(playerId);
        }

        player.attributes.movement = player.attributes.speed;
        player.attributes.action = 1;

        return playerId;
    }

    handleDisconnect(socket: Socket, roomId: string, server: Server): boolean {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (!roomInfo.isStarted) return false;

        roomInfo.getPlayer(socket.id).isActive = false;
        const isRoomDeleted = this.roomService.deleteRoomCheck(roomId);

        if (isRoomDeleted) {
            socket.leave(socket.data.roomId);
            delete socket.data.roomId;
            const activePlayers = roomInfo.getActivePlayerIds();

            if (activePlayers[0]) {
                const kickedLog: Log = {
                    title: 'Vous allez être redirigé à l\'accueil',
                    errors: ['Il ne reste plus assez de joueurs pour continuer la partie']
                }
                roomInfo.emitToPlayer(SocketEvent.kickedFromGame, kickedLog, activePlayers[0]);
                const lastPlayerSocket = server.sockets.sockets.get(activePlayers[0]);
                lastPlayerSocket.leave(roomId);
                delete lastPlayerSocket.data.roomId;
            }
        }

        return isRoomDeleted;
    }

    evadeAttempt(roomId: string, playerId: string) {
        this.combatService.evadeAttempt(roomId, playerId);
    }

    attackAttempt(roomId: string, playerId: string) {
        this.combatService.attackAttempt(roomId, playerId);
    }

    finishGame(roomId: string) {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const winner = roomInfo.winner;

        const endGameLog: Log = {
            title: `${roomInfo.getPlayer(winner).name} remporte la partie!`,
            errors: ['Vous serez maintenant redirigé au menu principal.'],
        }

        roomInfo.getPlayerList().forEach((player: Player) => {
            if (player.isActive) roomInfo.emitToPlayer(SocketEvent.kickedFromGame, endGameLog, player.id);
        })

        this.roomService.deleteRoom(roomId);
    }

    @OnEvent(GameEvents.playerDied)
    killPlayer(ids: GameIds) {
        console.log('kill player');
        console.log('roomid: ' + ids.room);
        const roomInfo = this.roomService.getRoomInfo(ids.room);
        console.log('roominfo' + roomInfo);
        const player = roomInfo.getPlayer(ids.player);

        if (roomInfo.turnOrder[roomInfo.currentTurn] === ids.player) this.invalidatePlayerTurn(player);

        this.movementService.returnPlayerToSpawn(roomInfo, ids.player);
    }

    private findTurnOrder(roomInfo: RoomInfo): void {
        const HALF_CHANCE = 0.5;

        roomInfo.turnOrder = Object.entries(roomInfo.players)
            .sort(([, p1], [, p2]) => p1.player.attributes.speed - p2.player.attributes.speed || Math.random() - HALF_CHANCE)
            .map(([id]) => id);
    }

    private selectStartingPos(roomInfo: RoomInfo): [number, Coords][] {
        const removeCount = roomInfo.maxPlayers - roomInfo.turnOrder.length;
        const startingPos = this.findStartingPos(roomInfo.board);

        const shuffledStartingPos = this.helper.shuffleArray(startingPos);
        const [posToRemove, remainingPos] = [shuffledStartingPos.slice(0, removeCount), shuffledStartingPos.slice(removeCount)];

        posToRemove.forEach((pos: Coords) => roomInfo.getBoardTile(pos).item = ItemType.NONE);
        roomInfo.turnOrder.forEach((playerId: string, i: number) => {
            const pos = remainingPos[i];
            roomInfo.getPlayerData(playerId).coords = { current: { ...pos }, init: { ...pos } };
            roomInfo.getBoardTile(pos).playerId = playerId;
        });

        return roomInfo.turnOrder.map((id: string) => [roomInfo.getPlayer(id).avatar, roomInfo.getPlayerCoords(id).init]);
    }

    private findStartingPos(board: GameBoardTile[][]): Coords[] {
        const startingPositions: Coords[] = [];

        board.forEach((row, y) => {
            row.forEach((cell, x) => {
                if (cell.item === ItemType.START) {
                    startingPositions.push({ x, y });
                }
            });
        });

        return startingPositions;
    }

    private invalidatePlayerTurn(player: Player) {
        player.attributes.action = 0;
        player.attributes.movement = 0;
    }
}
