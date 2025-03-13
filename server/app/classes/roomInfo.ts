import { GameBoardTile, PlayerCoords, PlayerData } from '@app-server/constants/interfaces';
import { BoardSizeKey, GameMode, GameSizeConfig } from '@common/constants';
import { Coords, GameInfo, Player, PlayerAttributes, ValidMove } from '@common/interfaces';
import { Server } from "socket.io";
import { Timer } from './timer';

export class RoomInfo {
    maxPlayers: number;
    joinedPlayers: number;
    isStarted: boolean;
    boardSize: BoardSizeKey;
    currentTurn: number;
    gameMode: GameMode;
    timer: Timer;
    turnOrder: string[];
    validMoves?: Record<string, ValidMove>;
    players: Record<string, PlayerData>;
    board: GameBoardTile[][];

    constructor(gameInfo: GameInfo, server: Server, roomId: string) {
        this.joinedPlayers = 0;
        this.currentTurn = -1;
        this.timer = new Timer(server, roomId);
        this.gameMode = gameInfo.gameMode;
        this.board = gameInfo.board;
        this.boardSize = gameInfo.size;
        this.maxPlayers = GameSizeConfig[gameInfo.size].maxPlayers;
        this.players = {};
    }

    get playerCount(): number {
        return Object.keys(this.players).length;
    }

    deleteValidMoves(): void {
        delete this.validMoves;
    }

    setPlayer(id: string, player: Player): void {
        this.players[id] = { player };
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
}