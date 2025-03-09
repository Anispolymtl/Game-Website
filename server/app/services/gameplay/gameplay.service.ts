import { directions, TileCost } from '@app-server/constants/constants';
import { PlayerCoords, RoomInfo } from '@app-server/constants/interfaces';
import { ItemType, TileType } from '@common/constants';
import { Coords, Player, ValidMove } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import FastPriorityQueue from 'fastpriorityqueue';
import { HelperService } from '../helper/helper.service';

@Injectable()
export class GameplayService {
    private playerCoords: Map<Player, PlayerCoords>;
    roomInfos: Record<string, RoomInfo>;

    constructor(private readonly helper: HelperService) {
        this.roomInfos = {};
    }

    setPlayer(player: Player, id: string): void {
        this.roomInfos['0000'] = {
            board: Array.from({ length: 10 }, () =>
                Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }))
            ),
            boardSize: 'SMALL',
            players: {},
        };

        this.roomInfos['0000'].board[4][4].playerId = id;
        this.roomInfos['0000'].board[5][4].type = TileType.WALL;
        this.roomInfos['0000'].board[3][4].type = TileType.WATER;

        this.roomInfos['0000'].players[id] = { player };
        this.roomInfos['0000'].players[id].coords = { init: { x: 4, y: 4 }, current: { x: 4, y: 4 } };
    }

    movePlayer(socketId: string, roomId: string, coords: Coords): Coords[] {
        const roomInfo = this.roomInfos[roomId];
        const isValid = Object.values(roomInfo.validMoves)
            .some((move) => move.coords.x === coords.x && move.coords.y === coords.y);
        const path: Coords[] = [];

        if (isValid) {
            const playerCoords = this.roomInfos[roomId].players[socketId].coords;
            delete this.roomInfos[roomId].board[playerCoords.current.y][playerCoords.current.x].playerId;
            // console.log(coords.current);
            // console.log(roomInfo.validMoves);
            path.push(...this.helper.reconstructPath(coords, roomInfo.validMoves));
            // console.log(path);
            // console.log(path[path.length - 1]);
            playerCoords.current = { ...path[path.length - 1] };
            // console.log(coords.current);
            this.roomInfos[roomId].board[playerCoords.current.y][playerCoords.current.x].playerId = socketId;
        }

        return path;
    }

    processValidMoves(id: string, speed: number, code: string): void {
        const pq = new FastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);

        const roomInfo: RoomInfo = this.roomInfos[code];
        roomInfo.validMoves = {} as Record<string, ValidMove>;


        pq.add({ coords: roomInfo.players[id].coords.current, cost: 0 });

        this.moveDjikstra(pq, speed, roomInfo);
        console.log(roomInfo.validMoves);
    }

    // Check if okay that its long
    private moveDjikstra(pq: FastPriorityQueue<ValidMove>, speed: number, roomInfo: RoomInfo): void {
        while (!pq.isEmpty()) {
            const current = pq.poll();
            const key = this.helper.toString(current.coords);

            if (roomInfo.validMoves[key] !== undefined && roomInfo.validMoves[key].cost <= current.cost) {
                continue;
            }

            if (current.previous !== undefined) {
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
        }

        if (!this.helper.isValidCoord(newCoords, roomInfo.boardSize)) {
            return null;
        }

        const tile = roomInfo.board[newCoords.y][newCoords.x];
        const newMoveCost = current.cost + TileCost[tile.type];
        const newKey = this.helper.toString(newCoords);

        let isValid = tile.playerId === undefined;
        isValid = isValid && (!roomInfo.validMoves[newKey] || newMoveCost < roomInfo.validMoves[newKey].cost);

        return isValid ? { coords: { ...newCoords }, cost: newMoveCost, previous: { ...current.coords } } : null;
    }
}
