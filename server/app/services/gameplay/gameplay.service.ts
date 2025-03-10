import { directions, TILE_COST } from '@app-server/constants/constants';
import { IngameId, RoomInfo } from '@app-server/constants/interfaces';
import { HelperService } from '@app-server/services/helper/helper.service';
import { Coords, Player, PlayerAttributes, ValidMove } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
// Getting naming convention error even if it is a class
// eslint-disable-next-line @typescript-eslint/naming-convention
import FastPriorityQueue from 'fastpriorityqueue';
import { RoomStateService } from '../room-state/room-state.service';

@Injectable()
export class GameplayService {
    constructor(private readonly roomService: RoomStateService, private readonly helper: HelperService) {}

    setPlayer(player: Player, id: string): void {
        // this.roomInfos['0000'] = {
        //     board: Array.from({ length: 10 }, () =>
        //         Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }))
        //     ),
        //     boardSize: 'SMALL',
        //     players: {},
        // };

        // this.roomInfos['0000'].board[4][4].playerId = id;
        // this.roomInfos['0000'].board[5][4].type = TileType.WALL;
        // this.roomInfos['0000'].board[3][4].type = TileType.WATER;

        // this.roomInfos['0000'].players[id] = { player };
        // this.roomInfos['0000'].players[id].coords = { init: { x: 4, y: 4 }, current: { x: 4, y: 4 } };
    }

    movePlayer(id: IngameId, coords: Coords): Coords[] {
        const roomInfo = this.roomService.getRoomInfo(id.room);
        const validMove = Object.values(roomInfo.validMoves)
            .find((move: ValidMove) => move.coords.x === coords.x && move.coords.y === coords.y);
        const path: Coords[] = [];

        if (validMove) {
            const attributes = this.roomService.getPlayerAttributes(id);
            attributes.movement = attributes.movement - validMove.cost;

            const playerCoords = this.roomService.getPlayerCoords(id);
            delete this.roomService.getBoardTile(id.room, playerCoords.current).playerId;

            path.push(...this.helper.reconstructPath(coords, roomInfo.validMoves));
            playerCoords.current = { ...path[path.length - 1] };
            roomInfo.board[playerCoords.current.y][playerCoords.current.x].playerId = socketId;
        }

        return path;
    }

    processValidMoves(id: string, speed: number, roomId: string): void {
        const pq = new FastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);

        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.validMoves = {} as Record<string, ValidMove>;

        pq.add({ coords: roomInfo.players[id].coords.current, cost: 0 });

        this.moveDjikstra(pq, speed, roomInfo);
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

    private updateMovement(attribute: PlayerAttributes, cost: number) {

    }

    private validateDjikstraDirection(current: ValidMove, direction: Coords, roomInfo: RoomInfo): ValidMove | null {
        const newCoords = {
            x: current.coords.x + direction.x,
            y: current.coords.y + direction.y,
        };

        if (!this.helper.isValidCoord(newCoords, roomInfo.boardSize)) {
            return null;
        }

        const tile = roomInfo.board[newCoords.y][newCoords.x];
        const newMoveCost = current.cost + TILE_COST[tile.type];
        const newKey = this.helper.toString(newCoords);

        let isValid = tile.playerId === undefined;
        isValid = isValid && (!roomInfo.validMoves[newKey] || newMoveCost < roomInfo.validMoves[newKey].cost);

        return isValid ? { coords: { ...newCoords }, cost: newMoveCost, previous: { ...current.coords } } : null;
    }
}
