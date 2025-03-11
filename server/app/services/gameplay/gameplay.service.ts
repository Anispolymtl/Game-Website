import { RoomInfo } from '@app-server/classes/roomInfo';
import { directions, TILE_COST } from '@app-server/constants/constants';
import { GameBoardTile } from '@app-server/constants/interfaces';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { BoardSizeKey, ItemType } from '@common/constants';
import { Coords, ValidMove } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
// Getting naming convention error even if it is a class
// eslint-disable-next-line @typescript-eslint/naming-convention
import FastPriorityQueue from 'fastpriorityqueue';

@Injectable()
export class GameplayService {
    constructor(private readonly roomService: RoomStateService, private readonly helper: HelperService) {}

    // setPlayer(player: Player, id: string): void {
    //     const board = Array.from({ length: 10 }, () =>
    //         Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }))
    //     );

    //     this.roomService.createRoom()
    //     this.roomInfos['0000'] = {

    //         boardSize: 'SMALL',
    //         players: {},
    //     };

    //     this.roomInfos['0000'].board[4][4].playerId = id;
    //     this.roomInfos['0000'].board[5][4].type = TileType.WALL;
    //     this.roomInfos['0000'].board[3][4].type = TileType.WATER;

    //     this.roomInfos['0000'].players[id] = { player };
    //     this.roomInfos['0000'].players[id].coords = { init: { x: 4, y: 4 }, current: { x: 4, y: 4 } };
    // }

    startGame(roomId: string) {
        const roomInfo: RoomInfo = this.roomService.getRoomInfo(roomId);
        this.findTurnOrder(roomInfo);
        this.selectStartingPos(roomInfo);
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
        const pq = new FastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);

        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.validMoves = {} as Record<string, ValidMove>;

        pq.add({ coords: roomInfo.getPlayerCoords(id).current, cost: 0 });

        this.moveDjikstra(pq, speed, roomInfo);
    }

    // Check if okay that its long
    private moveDjikstra(pq: FastPriorityQueue<ValidMove>, speed: number, roomInfo: RoomInfo): void {
        while (!pq.isEmpty()) {
            const current = pq.poll();
            const key = this.helper.toString(current.coords);

            if (roomInfo.validMoves[key] !== undefined && roomInfo.validMoves[key].cost <= current.cost) {
                continue;
            } else if (current.previous !== undefined) {
                roomInfo.validMoves[key] = { ...current };
            }

            for (const direction of Object.values(directions)) {
                const newMove = this.validateDjikstraDirection(current, direction, roomInfo);

                if (newMove && newMove.cost <= speed) {
                    pq.add(newMove);
                }
            }
        }
    }

    private validateDjikstraDirection(current: ValidMove, direction: Coords, roomInfo: RoomInfo): ValidMove | null {
        const newCoords = {
            x: current.coords.x + direction.x,
            y: current.coords.y + direction.y,
        };

        if (!this.helper.isValidCoord(newCoords, roomInfo.boardSize)) {
            return null;
        }

        const tile = roomInfo.getBoardTile(newCoords);
        const newMoveCost = current.cost + TILE_COST[tile.type];
        const newKey = this.helper.toString(newCoords);

        let isValid = tile.playerId === undefined;
        isValid = isValid && (!roomInfo.validMoves[newKey] || newMoveCost < roomInfo.validMoves[newKey].cost);

        return isValid ? { coords: { ...newCoords }, cost: newMoveCost, previous: { ...current.coords } } : null;
    }

    private findTurnOrder(roomInfo: RoomInfo) {
        roomInfo.turnOrder = Object.entries(roomInfo.players)
            .sort(([, p1], [, p2]) => p1.player.attributes.speed - p2.player.attributes.speed || Math.random() - 0.5)
            .map(([id]) => id);
    }

    private selectStartingPos(roomInfo: RoomInfo) {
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
    }

    private findStartingPos(board: GameBoardTile[][], boardSize: BoardSizeKey): Coords[] {
        const startingPositions: Coords[] = [];

        board.forEach((row, y) => {
            row.forEach((cell, x) => {
                if (cell.item === ItemType.START) {
                    startingPositions.push({ x, y });
                }
            });
        })

        return startingPositions;
    }
}
