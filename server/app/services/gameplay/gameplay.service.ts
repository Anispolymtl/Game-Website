import { RoomInfo } from '@app-server/classes/roomInfo';
import { GameBoardTile } from '@app-server/constants/interfaces';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { BoardSizeKey, ItemType } from '@common/constants';
import { Coords, GameStartResponse, Player, ValidMove } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { CharacterMovementServiceService } from '../character-movement-service/character-movement-service.service';

@Injectable()
export class GameplayService {
    constructor(
        private readonly roomService: RoomStateService,
        private readonly helper: HelperService,
        private readonly movementService: CharacterMovementServiceService,
    ) {}

    async setPlayer(player: Player, playerId: string, gameInfoId: string, roomId: string): Promise<void> {
        const roomInfo = await this.roomService.createRoom(gameInfoId, roomId);

        roomInfo.players[playerId] = { player };
    }

    startGame(roomId: string): GameStartResponse {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        this.findTurnOrder(roomInfo);
        const avatarPos = this.selectStartingPos(roomInfo);

        const board = roomInfo.board.map((row) => row.map(({ playerId, ...tile }) => tile));
        return { board, avatarPos, boardSize: roomInfo.boardSize, gameMode: roomInfo.gameMode };
    }

    movePlayer(roomId: string, socketId: string, coords: Coords): Coords[] {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const validMove = Object.values(roomInfo.validMoves)
            .find((move: ValidMove) => move.coords.x === coords.x && move.coords.y === coords.y);
        const path: Coords[] = [];

        if (validMove) {
            const attributes = roomInfo.getPlayerAttributes(socketId);
            attributes.movement = attributes.movement - validMove.cost;

            const playerCoords = roomInfo.getPlayerCoords(socketId);
            delete roomInfo.getBoardTile(playerCoords.current).playerId;

            path.push(...this.helper.reconstructPath(coords, roomInfo.validMoves));
            playerCoords.current = { ...path[path.length - 1] };
            roomInfo.getBoardTile(playerCoords.current).playerId = socketId;
        }

        return path;
    }

    processValidMoves(id: string, speed: number, roomId: string): void {
        this.movementService.processValidMoves(id, speed, roomId);
    }

    private findTurnOrder(roomInfo: RoomInfo): void {
        roomInfo.turnOrder = Object.entries(roomInfo.players)
            .sort(([, p1], [, p2]) => p1.player.attributes.speed - p2.player.attributes.speed || Math.random() - 0.5)
            .map(([id]) => id);
    }

    private selectStartingPos(roomInfo: RoomInfo): [number, Coords][] {
        const removeCount = roomInfo.maxPlayers - roomInfo.turnOrder.length;
        const startingPos = this.findStartingPos(roomInfo.board, roomInfo.boardSize);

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

    private findStartingPos(board: GameBoardTile[][], boardSize: BoardSizeKey): Coords[] {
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
}
