import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { DIRECTIONS, TILE_COST } from '@app-server/constants/constants';
import { GameBoardTile, GameIds, PlayerData } from '@app-server/constants/interfaces';
import { CombatService } from '@app-server/services/combat/combat.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { GameMode, ItemType } from '@common/enums';
import { AvatarWarp, Coords, Player, UpdateTileTypeResponse, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
// Getting naming convention error even if it is a class
// eslint-disable-next-line @typescript-eslint/naming-convention
import FastPriorityQueue from 'fastpriorityqueue';


@Injectable()
export class CharacterMovementService {
    constructor(
        private readonly roomService: RoomStateService,
        private readonly helper: HelperService,
        private readonly combatService: CombatService,
    ) {}

    doAction(roomId: string, playerId: string, coords: Coords): boolean {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        if (roomInfo.turnOrder[roomInfo.currentTurn] !== playerId) return true;

        if (!this.isValidAction(roomInfo, coords)) return true;

        const tile = roomInfo.getBoardTile(coords);
        const player = roomInfo.getPlayer(playerId);

        let isAction = false;
        if (tile.playerId) {
            if (!this.engageCombat(roomInfo, tile, player)) {
                return false;
            }
        } else if (this.helper.isTileDoor(tile.type)) {
            tile.type = this.helper.reverseDoorState(tile.type);
            roomInfo.emitToRoom(SocketEvent.UpdateTileType, { coords, type: tile.type } as UpdateTileTypeResponse);
            // Handling item FUNCTION1 effect here, no itemService necessary
            if (!player.inventory.includes(ItemType.FUNCTION1)) {
                player.attributes.action--;
            }
            isAction = true;
        }

        roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, player, playerId);
        return isAction;
    }

    movePlayer(roomId: string, playerId: string, coords: Coords): Coords[] {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const validMove = Object.values(roomInfo.turnData.moves)
            .find((move: ValidMove) => move.coords.x === coords.x && move.coords.y === coords.y);
        const path: Coords[] = [];

        if (roomInfo.turnOrder[roomInfo.currentTurn] !== playerId) {
            return path;
        }

        if (validMove) {
            const fullPath = this.helper.reconstructPath(coords, roomInfo.turnData.moves);
            if (this.checkIfItemOnPath(roomInfo, fullPath, path, playerId)) {
                return path;
            }
            this.updateRemainingMovement(roomInfo, playerId, validMove.cost);
            this.updatePlayerBoardPos(roomInfo, playerId, path[path.length - 1]);
            roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, roomInfo.getPlayer(playerId), playerId);
            return fullPath;
        }
        roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, roomInfo.getPlayer(playerId), playerId);
        return path;
    }

    processValidMoves(roomId: string, playerId: string, movement: number): void {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.turnData.actions = this.processValidActions(roomId, playerId);
        const pq = new FastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);

        roomInfo.turnData.moves = {} as Record<string, ValidMove>;

        pq.add({ coords: roomInfo.getPlayerCoords(playerId).current, cost: 0 });

        this.moveDjikstra(pq, movement, roomInfo);

        if (roomInfo.isTurnDone()) {
            roomInfo.timer.end();
        }
    }

    processValidActions(roomId: string, playerId: string): Coords[] {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        if (!roomInfo) return;
        const playerData = roomInfo.getPlayerData(playerId);
        if (!playerData) return;
        const actionsLeft = playerData.player.attributes.action;
        const currentCoords = playerData.coords.current;

        return this.addNewActions(roomInfo, currentCoords, actionsLeft, playerData);
    }

    returnPlayerToSpawn(roomInfo: RoomInfo, playerId: string): void {
        const playerData = roomInfo.getPlayerData(playerId);

        const nearestFreeCoords = this.findNearestFreeSpot(roomInfo, playerData.coords.init, playerId);
        delete roomInfo.getBoardTile(playerData.coords.current).playerId;
        playerData.coords.current = nearestFreeCoords;

        roomInfo.getBoardTile(nearestFreeCoords).playerId = playerId;
        roomInfo.emitToRoom(SocketEvent.WarpPlayer, { avatar: playerData.player.avatar, coords: nearestFreeCoords } as AvatarWarp);
    }

    warpRequest(ids: GameIds, coords: Coords): boolean {
        const roomInfo = this.roomService.getRoomInfo(ids.room);
        if (!roomInfo.isDebug) return false;

        if (roomInfo.turnOrder[roomInfo.currentTurn] !== ids.player) return false;

        return  this.handleWarp(roomInfo, coords, ids);
    }

    private findNearestFreeSpot(roomInfo: RoomInfo, coords: Coords, playerId: string): Coords {
        const pq = new FastPriorityQueue<ValidMove>((a, b) => a.cost < b.cost);
        const visited = new Set<string>();
        pq.add({ coords, cost: 0 });

        while (!pq.isEmpty()) {
            const position = pq.poll();
            const posKey = this.helper.toString(position.coords);

            if (this.isNodeVisited(visited, posKey)) continue;

            visited.add(posKey);

            if (this.isFreeTile(roomInfo, position.coords, playerId)) {
                return position.coords;
            }
            this.addDirections(pq, position, roomInfo);
        }
        return null;
    }

    private addDirections(pq: FastPriorityQueue<ValidMove>, position: ValidMove, roomInfo: RoomInfo): void {
        for (const direction of Object.values(DIRECTIONS)) {
            const newCoords = this.helper.addCoords(position.coords, direction);
            if (!this.helper.isValidCoord(newCoords, roomInfo.boardSize)) continue;

                const newDistance = this.calculateManhattanDistance(position.coords, newCoords);
                pq.add({ coords: newCoords, cost: newDistance });
            }
        }
  

    private isNodeVisited(visited: Set<string>, nodeKey: string): boolean {
        return visited.has(nodeKey);
    }

    private updateRemainingMovement(roomInfo: RoomInfo, playerId: string, cost: number): void {
        const attributes = roomInfo.getPlayerAttributes(playerId);
        attributes.movement = attributes.movement - cost;
    }

    private updatePlayerBoardPos(roomInfo: RoomInfo, playerId: string, newPos: Coords): void {
        const playerCoords = roomInfo.getPlayerCoords(playerId);
        delete roomInfo.getBoardTile(playerCoords.current).playerId;

        playerCoords.current = { ...newPos };
        roomInfo.getBoardTile(playerCoords.current).playerId = playerId;
    }

    private moveDjikstra(pq: FastPriorityQueue<ValidMove>, movement: number, roomInfo: RoomInfo): void {
        while (!pq.isEmpty()) {
            const current = pq.poll();
            const key = this.helper.toString(current.coords);

            if (roomInfo.turnData.moves[key] && roomInfo.turnData.moves[key].cost <= current.cost) {
                continue;
            } else if (current.previous) {
                roomInfo.turnData.moves[key] = { ...current };
            }

            for (const direction of Object.values(DIRECTIONS)) {
                const newMove = this.validateDjikstraDirection(current, direction, roomInfo);

                if (newMove && newMove.cost <= movement) {
                    pq.add(newMove);
                }
            }
        }
    }

    private validateDjikstraDirection(current: ValidMove, direction: Coords, roomInfo: RoomInfo): ValidMove | null {
        const newCoords = this.helper.addCoords(current.coords, direction);

        if (!this.helper.isValidCoord(newCoords, roomInfo.boardSize)) {
            return null;
        }

        const tile = roomInfo.getBoardTile(newCoords);
        const newMoveCost = current.cost + TILE_COST[tile.type];
        const newKey = this.helper.toString(newCoords);

        let isValid = tile.playerId === undefined;
        isValid = isValid && (!roomInfo.turnData.moves[newKey] || newMoveCost < roomInfo.turnData.moves[newKey].cost);

        return isValid ? { coords: { ...newCoords }, cost: newMoveCost, previous: { ...current.coords } } : null;
    }

    private isValidAction(roomInfo: RoomInfo, coords: Coords): boolean {
        return roomInfo.turnData.actions.some(
            (validAction: Coords) => coords.x === validAction.x && coords.y === validAction.y
        );
    }
    private calculateManhattanDistance(from: Coords, to: Coords): number {
        return Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
    }

    private isFreeTile(roomInfo: RoomInfo, coords: Coords, playerId: string): boolean {
        return this.helper.isGameTileFree(roomInfo.getBoardTile(coords), playerId);
    }

    private engageCombat(roomInfo: RoomInfo, tile: GameBoardTile, player: Player): boolean {
        const targetPlayer = roomInfo.getPlayer(tile.playerId);

        if (roomInfo.gameMode === GameMode.CTF && player.team === targetPlayer.team) {
            roomInfo.emitToPlayer(SocketEvent.TeamCombatError, null, player.id);
            return false;
        }

        this.combatService.startCombat(roomInfo.id, player.id, tile.playerId);
        player.attributes.action--;
        return true;
    }

    private checkIfItemOnPath(roomInfo: RoomInfo, fullPath: Coords[], path: Coords[], playerId: string): boolean {
        for (const currentCoords of fullPath) {
            path.push(currentCoords);

            const tile = roomInfo.getBoardTile(currentCoords);
            if (tile.item !== ItemType.NONE) {
                const finalMove = Object.values(roomInfo.turnData.moves)
                    .find((move: ValidMove) => move.coords.x === currentCoords.x && move.coords.y === currentCoords.y);
                this.updateRemainingMovement(roomInfo, playerId, finalMove.cost);
                this.updatePlayerBoardPos(roomInfo, playerId, currentCoords);

                roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, roomInfo.getPlayer(playerId), playerId);
                return true;
            }
        }
        return false;
    }

    private handleWarp(roomInfo: RoomInfo, coords: Coords, ids: GameIds): boolean {
        const tile = roomInfo.getBoardTile(coords);
        if (this.helper.isGameTileFree(tile) && tile.item !== ItemType.START) {
            const playerCoords = roomInfo.getPlayerCoords(ids.player);

            delete roomInfo.getBoardTile(playerCoords.current).playerId;
            tile.playerId = ids.player;
            playerCoords.current = coords;

            roomInfo.emitToRoom(SocketEvent.WarpPlayer, {
                avatar: roomInfo.getPlayer(ids.player).avatar,
                coords
            } as AvatarWarp);
            return true;
        } 
        return false;
    }

    private addNewActions(roomInfo: RoomInfo, currentCoords: Coords, actionsLeft: number, playerData: PlayerData): Coords[] {
        const actions: Coords[] = [];
        for (const direction of Object.values(DIRECTIONS)) {
            const newCoords = this.helper.addCoords(currentCoords, direction);
            if (!this.helper.isValidCoord(newCoords, roomInfo.boardSize)) continue;

            const tile = roomInfo.getBoardTile(newCoords);
            // Items type 3 handling
            if ((tile.playerId && actionsLeft > 0)
                || (this.helper.isTileDoor(tile.type) && actionsLeft > 0)
                || (this.helper.isTileDoor(tile.type) && playerData.player.inventory.includes(ItemType.FUNCTION1))) {
                actions.push(newCoords);
            }
        }
        return actions;
    }
}
