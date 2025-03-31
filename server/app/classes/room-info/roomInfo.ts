import { Timer } from '@app-server/classes/timer/timer';
import { GameBoardTile, PlayerData } from '@app-server/constants/interfaces';
import { BoardSizeKey, GameMode, GameSizeConfig, MIN_ROOM_PLAYERS } from '@common/constants';
import { Coords, GameInfo, Player, PlayerAttributes, PlayerCoords, turnData } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Server } from 'socket.io';

export interface ChatMessage {
    author: string;
    content: string;
    timestamp: string;
}

export class RoomInfo {
    maxPlayers: number;
    joinedPlayers: number;
    isStarted: boolean;
    isLocked: boolean;
    boardSize: BoardSizeKey;
    currentTurn: number;
    gameMode: GameMode;
    timer: Timer;
    turnOrder: string[];
    turnData: turnData;
    players: Record<string, PlayerData>;
    board: GameBoardTile[][];
    winner?: string;
    messages: ChatMessage[];

    isDebug: boolean;
    combatOrder?: string[];
    currentAttacker?: number;

    private roomId: string;
    private server: Server;

    constructor(gameInfo: GameInfo, server: Server, roomId: string) {
        this.roomId = roomId;
        this.server = server;
        this.turnData = {};
        this.isStarted = false;
        this.isLocked = false;
        this.isDebug = false;
        this.joinedPlayers = 0;
        this.currentTurn = -1;
        this.timer = new Timer(server, roomId);
        this.gameMode = gameInfo.gameMode;
        this.board = gameInfo.board;
        this.boardSize = gameInfo.size;
        this.maxPlayers = GameSizeConfig[gameInfo.size].maxPlayers;
        this.players = {};
        this.messages = [];
    }

    get id(): string {
        return this.roomId;
    }

    get playerCount(): number {
        return Object.keys(this.players).length;
    }

    get activePlayerCount(): number {
        return this.getActivePlayerIds().length;
    }

    isPreStartEmpty(): boolean {
        return !this.isStarted && this.playerCount === 0;
    }

    isPostStartEmpty(): boolean {
        return this.isStarted && this.activePlayerCount <= 1;
    }

    emitToRoom(event: SocketEvent, data) {
        this.server.to(this.roomId).emit(event, data);
    }

    emitToCombat(event: SocketEvent, data) {
        this.combatOrder.forEach((playerId: string) => this.server.to(playerId).emit(event, data));
    }

    emitToPlayer(event: SocketEvent, data, playerId: string) {
        this.server.to(playerId).emit(event, data);
    }

    isFull(): boolean {
        return this.playerCount === this.maxPlayers;
    }

    isTurnDone(): boolean {
        return Object.keys(this.turnData.moves).length === 0 && this.turnData.actions.length === 0 && !this.isDebug;
    }

    getActivePlayerIds(): string[] {
        return Object.entries(this.players)
            .filter(([, playerData]) => playerData.player.isActive)
            .map(([playerId]) => playerId);
    }

    hasMinPlayers(): boolean {
        return this.playerCount >= MIN_ROOM_PLAYERS;
    }

    setPlayer(id: string, player: Player): void {
        this.players[id] = { player };
    }

    removePlayer(id: string) {
        const playerData = this.players[id];
        return playerData ? delete this.players[id] : false;
    }

    getPlayerList(): Player[] {
        return Object.values(this.players).map((playerData: PlayerData) => playerData.player);
    }

    getBoardTile(coords: Coords): GameBoardTile {
        return this.board[coords.y][coords.x];
    }

    getPlayer(playerId: string): Player {
        return this.getPlayerData(playerId).player;
    }

    getPlayerCoords(playerId: string): PlayerCoords | undefined {
        return this.getPlayerData(playerId).coords;
    }

    getPlayerAttributes(playerId: string): PlayerAttributes {
        return this.getPlayer(playerId).attributes;
    }

    getPlayerData(playerId: string): PlayerData {
        return this.players[playerId];
    }

    addMessage(message: ChatMessage): void {
        this.messages.push(message);
        const maxMessages = 100; // Limite pour éviter une utilisation excessive de la mémoire
        if (this.messages.length > maxMessages) {
            this.messages.shift();
        }
    }

    getMessages(): ChatMessage[] {
        return this.messages;
    }
}