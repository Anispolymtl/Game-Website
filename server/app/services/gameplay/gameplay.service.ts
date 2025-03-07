import { directions, TileCost } from '@app-server/constants/constants';
import { PlayerCoords, RoomInfo, ValidMove } from '@app-server/constants/interfaces';
import { ItemType, TileType } from '@common/constants';
import { Coords, Player } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import FastPriorityQueue from 'fastpriorityqueue';
import { HelperService } from '../helper/helper.service';

@Injectable()
export class GameplayService {
    private playerCoords: Map<Player, PlayerCoords>;
    private roomBoards: Record<string, RoomInfo>;

    constructor(private readonly helper: HelperService) {
        this.roomBoards = {};
    }

    // validateMove(start: Coords, end: Coords, code: string): Coords[] {

    // }

    setPlayer(): void {
        this.roomBoards['0000'] = {
            board: Array.from({ length: 10 }, () =>
                Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }))
            ), boardSize: 'SMALL'
        };

        this.roomBoards['0000'].board[4][4].avatar = 1;

        this.processValidMoves({ x: 4, y: 4 }, 2, '0000');
        console.log(this.roomBoards['0000'].validMoves);
    }

    processValidMoves(start: Coords, speed: number, code: string): void {
        const pq = new FastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);

        const roomInfo: RoomInfo = this.roomBoards[code];
        roomInfo.validMoves = {} as Record<string, ValidMove>;
        const startKey = this.helper.toString(start);

        pq.add({ coords: start, cost: 0 });

        this.moveDjikstra(startKey, pq, speed, roomInfo);
    }

    // Check if okay that its long
    private moveDjikstra(startKey: string, pq: FastPriorityQueue<ValidMove>, speed: number, roomInfo: RoomInfo): void {
        while (!pq.isEmpty()) {
            const current = pq.poll();
            const key = this.helper.toString(current.coords);

            if (roomInfo.validMoves[key] !== undefined && roomInfo.validMoves[key].cost <= current.cost) {
                continue;
            }

            if (startKey != key) {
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

        let isValid = tile.avatar === undefined;
        isValid = isValid && (!roomInfo.validMoves[newKey] || newMoveCost < roomInfo.validMoves[newKey].cost);

        return isValid ? { coords: { ...newCoords }, cost: newMoveCost, previous: { ...current.coords } } : null;
    }
}
