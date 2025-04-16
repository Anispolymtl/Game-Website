import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { GameEvents } from '@app-server/constants/enums';
import { GameBoardTile, GameIds, PlayerData } from '@app-server/constants/interfaces';
import { CharacterMovementService } from '@app-server/services/character-movement/character-movement.service';
import { CombatService } from '@app-server/services/combat/combat.service';
import { ItemService } from '@app-server/services/item/item.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { GameMode, ItemType } from '@common/enums';
import { Coords, GameStartResponse, GameWinner, Log, Player, PlayerLeftResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Server, Socket } from 'socket.io';

@Injectable()
export class GameplayService {
    constructor(
        private readonly roomService: RoomStateService,
        private readonly movementService: CharacterMovementService,
        private readonly combatService: CombatService,
        private readonly eventEmitter: EventEmitter2,
        private readonly itemService: ItemService,
    ) {}

    @OnEvent(GameEvents.PlayerDied)
    killPlayer(ids: GameIds): void {
        const roomInfo = this.roomService.getRoomInfo(ids.room);
        const player = roomInfo.getPlayer(ids.player);

        if (roomInfo.turnOrder[roomInfo.currentTurn] === ids.player) {
            this.invalidatePlayerTurn(player);
        }

        const attacker = roomInfo.getPlayer(roomInfo.combatOrder[0]);
        const defender = roomInfo.getPlayer(roomInfo.combatOrder[1]);

        this.itemService.handleCondItemEffect(attacker, defender, false);
        if (attacker.isWinner) {
            this.itemService.handleItemsDrop(roomInfo, defender.id);
            attacker.isWinner = false;
        } else {
            this.itemService.handleItemsDrop(roomInfo, attacker.id);
            defender.isWinner = false;
        }

        this.movementService.returnPlayerToSpawn(roomInfo, ids.player);
    }

    startGame(roomId: string, isDebug: boolean): GameStartResponse {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        roomInfo.isDebug = isDebug;
        this.findTurnOrder(roomInfo);

        if (roomInfo.gameMode === GameMode.CTF) {
            this.assignTeams(roomInfo);
        }
        const avatarPos = this.selectStartingPos(roomInfo);

        const playerList = roomInfo.turnOrder.map((playerId: string) => roomInfo.getPlayer(playerId));
        this.replaceRandomItems(roomInfo.board);

        const board = roomInfo.board.map((row) => row.map((tile) => {
            const newTile = { ...tile };
            delete newTile.playerId;
            return newTile;
        }));

        return { board, avatarPos, boardSize: roomInfo.boardSize, gameMode: roomInfo.gameMode, isDebug: roomInfo.isDebug, playerList };
    }

    doAction(roomId: string, playerId: string, coords: Coords): boolean {
        return this.movementService.doAction(roomId, playerId, coords);
    }

    movePlayer(roomId: string, playerId: string, coords: Coords): Coords[] {
        return this.movementService.movePlayer(roomId, playerId, coords);
    }

    processValidMoves(roomId: string, playerId: string, movement: number): void {
        this.movementService.processValidMoves(roomId, playerId, movement);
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

        const leavingPlayerData = roomInfo.getPlayerData(socket.id);
        leavingPlayerData.player.isActive = false;
        const isRoomDeleted = this.roomService.deleteRoomCheck(roomId);

        if (isRoomDeleted) {
            socket.leave(socket.data.roomId);
            delete socket.data.roomId;
            const activePlayers = roomInfo.getActivePlayerIds();

            if (activePlayers[0]) {
                this.kickLastPlayer(roomInfo, activePlayers[0], server);
            }
        } else {
            this.updatePlayerLeaving(roomInfo, leavingPlayerData);
            if (leavingPlayerData.player.isInCombat) {
                this.combatService.combattantLeft(roomInfo, leavingPlayerData.player);
            }
        }
        return isRoomDeleted;
    }

    warpRequest(ids: GameIds, coords: Coords): boolean {
        return this.movementService.warpRequest(ids, coords);
    }

    evadeAttempt(roomId: string, playerId: string): void {
        this.combatService.evadeAttempt(roomId, playerId);
    }

    attackAttempt(roomId: string, playerId: string): void {
        this.combatService.attackAttempt(roomId, playerId);
    }

    finishGame(roomId: string): void {
        const roomInfo = this.roomService.getRoomInfo(roomId);
        const winner = roomInfo.winner;
        const gameWinner: GameWinner = {};
        let endGameLog: Log;

        if (roomInfo.gameMode === GameMode.CTF) {
            gameWinner.team = roomInfo.getPlayer(winner).team;
            endGameLog = {
                title: `L'équipe ${gameWinner.team} remporte la partie!`,
                errors: [`${roomInfo.getPlayer(winner).name} a réussi à ramener le drapeau à sa base!`]
            };
        } else {
            gameWinner.name = roomInfo.getPlayer(winner).name;
            endGameLog = {
                title: `${roomInfo.getPlayer(winner).name} remporte la partie!`,
                errors: ['Vous serez maintenant redirigé au menu principal.']
            };
        }

        roomInfo.getPlayerList().forEach((player: Player) => {
            if (player.isActive) {
                roomInfo.emitToPlayer(SocketEvent.EndGame, endGameLog, player.id);
                roomInfo.emitToPlayer(SocketEvent.GameWinner, gameWinner, player.id);
            }
        });
        this.roomService.deleteRoom(roomId);
    }

    checkCTFWinCondition(roomInfo: RoomInfo, playerId: string): void {
        const playerData = roomInfo.getPlayerData(playerId);
        const currentPos = playerData.coords.current;
        const initialPos = playerData.coords.init;

        if (roomInfo.gameMode === GameMode.CTF
            && playerData.player.hasFlag
            && currentPos.x === initialPos.x
            && currentPos.y === initialPos.y) {
            roomInfo.winner = playerData.player.id;
        }
    }

    private replaceRandomItems(board: GameBoardTile[][]): void {
        const itemsOnBoard = this.collectItemsOnBoard(board);
        const availableItems = this.prepareAvailableItems(itemsOnBoard);

        this.applyReplacements(board, availableItems);
    }

    private collectItemsOnBoard(board: GameBoardTile[][]): Set<ItemType> {
        const itemsOnBoard = new Set<ItemType>();
        board.forEach((row) => {
            row.forEach((tile) => {
                if (tile.item !== ItemType.RANDOM && tile.item !== ItemType.NONE &&
                    tile.item !== ItemType.FLAG && tile.item !== ItemType.START) {
                    itemsOnBoard.add(tile.item);
                }
            });
        });
        return itemsOnBoard;
    }

    private prepareAvailableItems(itemsOnBoard: Set<ItemType>): ItemType[] {
        const availableItems: ItemType[] = [];
        Object.values(ItemType)
            .filter((item) =>
                typeof item === 'number' &&
                item !== ItemType.NONE &&
                item !== ItemType.RANDOM &&
                item !== ItemType.START &&
                item !== ItemType.FLAG
            )
            .forEach((item) => {
                if (!itemsOnBoard.has(item as ItemType)) {
                    availableItems.push(item as ItemType);
                }
            });
        return availableItems;
    }

    private applyReplacements(board: GameBoardTile[][], availableItems: ItemType[]): void {
        board.forEach((row) => {
            row.forEach((tile) => {
                if (tile.item === ItemType.RANDOM) {
                    this.replaceRandomTile(tile, availableItems);
                }
            });
        });
    }

    private replaceRandomTile(tile: GameBoardTile, availableItems: ItemType[]): void {
        const hasAvailableItems = availableItems.length > 0;

        if (hasAvailableItems) {
            const randomIndex = Math.floor(Math.random() * availableItems.length);
            tile.item = availableItems[randomIndex];
            availableItems.splice(randomIndex, 1);
        } else {
            tile.item = ItemType.NONE;
        }
    }

    private updatePlayerLeaving(roomInfo: RoomInfo, leavingPlayerData: PlayerData): void {
        if (leavingPlayerData.player.isOrganizer && roomInfo.isDebug) {
            roomInfo.isDebug = false;
            roomInfo.emitToRoom(SocketEvent.UpdateDebugMode, roomInfo.isDebug);
        }
        if (leavingPlayerData.coords.current) {
            delete roomInfo.getBoardTile(leavingPlayerData.coords.current).playerId;
        }
        roomInfo.getBoardTile(leavingPlayerData.coords.init).item = ItemType.NONE;
        roomInfo.emitToRoom(SocketEvent.PlayerLeft, {
            playerCoords: leavingPlayerData.coords,
            avatar: leavingPlayerData.player.avatar,
            name: leavingPlayerData.player.name,
            hasItems: leavingPlayerData.player.inventory.some((item) => item !== ItemType.NONE),
        } as PlayerLeftResponse);

        this.itemService.handleItemsDrop(roomInfo, leavingPlayerData.player.id);
        delete leavingPlayerData.coords;
        this.eventEmitter.emit(GameEvents.SendData, { room: roomInfo.id, player: roomInfo.turnOrder[roomInfo.currentTurn] } as GameIds);
    }

    private kickLastPlayer(roomInfo: RoomInfo, playerId: string, server: Server): void {
        const kickedLog: Log = {
            title: 'Vous allez être redirigé à l\'accueil',
            errors: ['Il ne reste plus assez de joueurs pour continuer la partie']
        };
        roomInfo.emitToPlayer(SocketEvent.KickedFromGame, kickedLog, playerId);
        const lastPlayerSocket = server.sockets.sockets.get(playerId);
        lastPlayerSocket.leave(roomInfo.id);
        delete lastPlayerSocket.data.roomId;
    }

    private findTurnOrder(roomInfo: RoomInfo): void {
        const HALF_CHANCE = 0.5;

        roomInfo.turnOrder = Object.entries(roomInfo.players)
            .sort(([, p1], [, p2]) => p2.player.attributes.speed - p1.player.attributes.speed || Math.random() - HALF_CHANCE)
            .map(([id]) => id);
    }

    private selectStartingPos(roomInfo: RoomInfo): [number, Coords][] {
        const removeCount = roomInfo.maxPlayers - roomInfo.turnOrder.length;
        const startingPos = this.findStartingPos(roomInfo.board);

        const shuffledStartingPos = this.shuffleArray(startingPos);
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

    private invalidatePlayerTurn(player: Player): void {
        player.attributes.action = 0;
        player.attributes.movement = 0;
    }

    private assignTeams(roomInfo: RoomInfo): void {
        if (roomInfo.gameMode !== GameMode.CTF) return;

        const players = roomInfo.turnOrder;
        const shuffledPlayers = this.shuffleArray([...players]);
        const halfLength = players.length / 2;

        shuffledPlayers.forEach((playerId, index) => {
            const player = roomInfo.getPlayer(playerId);
            player.team = index < halfLength ? 'WIZARDS' : 'WARRIORS';
        });
    }

    private shuffleArray<T>(arr: T[]): T[] {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }

        return arr;
    }
}
