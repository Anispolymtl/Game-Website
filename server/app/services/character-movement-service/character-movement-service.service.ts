import { Injectable } from '@nestjs/common';
import { HelperService } from '../helper/helper.service';
import { RoomStateService } from '../room-state/room-state.service';
import { RoomInfo } from '@app-server/classes/roomInfo';
import { directions, TILE_COST } from '@app-server/constants/constants';
import { Coords, ValidMove } from '@common/interfaces';
// Getting naming convention error even if it is a class
// eslint-disable-next-line @typescript-eslint/naming-convention
import FastPriorityQueue from 'fastpriorityqueue';

@Injectable()
export class CharacterMovementServiceService {
    constructor(
        private readonly roomService: RoomStateService,
        private readonly helper: HelperService,
    ) {}

    processValidMoves(id: string, speed: number, roomId: string): void {
        const pq = new FastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);

        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.validMoves = {} as Record<string, ValidMove>;

        pq.add({ coords: roomInfo.getPlayerCoords(id).current, cost: 0 });

        this.moveDjikstra(pq, speed, roomInfo);
    }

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
}
