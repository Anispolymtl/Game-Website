import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board/board.service';
import { GameActionsService } from '@app/services/game-actions/game-actions.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ClickType, ItemType, MouseButton } from '@common/constants';
import {
    AvatarMoves,
    AvatarWarp,
    Coords,
    GameStartResponse,
    Log,
    Player,
    PlayerLeftResponse,
    turnData,
    UpdateTileTypeResponse,
} from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameplayManagerService implements TileInteractionService {
    isTurn: boolean;
    currentPlayerName: string;

    isDebug: boolean;

    private readonly playerService: PlayerService;
    private readonly socketService: SocketClientService;
    private readonly boardService: BoardService;
    private readonly notificationService: NotificationPopupService;
    private readonly gameActionsService: GameActionsService;
    private readonly router: Router;

    private isActionMode: BehaviorSubject<boolean>;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.boardService = inject(BoardService);
        this.notificationService = inject(NotificationPopupService);
        this.router = inject(Router);
        this.playerService = inject(PlayerService);
        this.gameActionsService = inject(GameActionsService);

        this.isActionMode = new BehaviorSubject<boolean>(false);

        this.isDebug = false;

        this.isTurn = false;
        this.currentPlayerName = '';

        this.configureSockets();
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        if (clickEvent.type === ClickType.DOWN) {
            this.handleMouseDown(clickEvent);
        } else if (clickEvent.type === ClickType.ENTER) {
            this.handleMouseEnter(clickEvent);
        } else if (clickEvent.type === ClickType.LEAVE) {
            this.handleMouseLeave();
        }
    }

    leaveGame(): void {
        this.socketService.emit(SocketEvent.leaveRoom);
        this.router.navigate(['/home']);
    }

    startGame(): void {
        this.socketService.emit(SocketEvent.startGame, this.isDebug);
    }

    getActionModeObservable() {
        return this.isActionMode.asObservable();
    }

    updateActionMode() {
        if (this.isTurn) {
            this.isActionMode.next(!this.isActionMode.value);
            this.gameActionsService.updateMoveAction(this.isActionMode.value);
        }
    }

    endTurnRequest() {
        if (this.isTurn) {
            this.socketService.emit(SocketEvent.endTurn);
        }
    }

    enableDebug() {
        if (this.playerService.getPlayer.isOrganizer) {
            console.log('debug activation request');
            this.socketService.emit(SocketEvent.updateDebugMode, !this.isDebug);
        }
    }

    private configureSockets() {
        this.socketService.on(SocketEvent.updateTileType, (res: UpdateTileTypeResponse) => this.boardService.updateTileType(res.coords, res.type));
        this.socketService.on(SocketEvent.movePlayer, (avatarMoves: AvatarMoves) => this.gameActionsService.moveSequence(avatarMoves));
        this.socketService.on(SocketEvent.sendTurnData, (data: turnData) => this.processTurnData(data));
        this.socketService.on(SocketEvent.startGame, (game: GameStartResponse) => this.gameStarted(game));
        this.socketService.on(SocketEvent.endTurn, () => this.endTurn());
        this.socketService.on(SocketEvent.kickedFromGame, (kickedLog: Log) => this.kicked(kickedLog));
        this.socketService.on(SocketEvent.warpPlayer, (avatarWarp: AvatarWarp) => this.gameActionsService.warpPlayer(avatarWarp));
        this.socketService.on(SocketEvent.nextTurn, (playerName: string) => this.updateCurrentPlayer(playerName));
        this.socketService.on(SocketEvent.updateDebugMode, (isDebug: boolean) => (this.isDebug = isDebug));
        this.socketService.on(SocketEvent.playerLeft, (leftResponse: PlayerLeftResponse) => this.removePlayer(leftResponse));
    }

    private removePlayer(leftResponse: PlayerLeftResponse) {
        this.boardService.removeAvatar(leftResponse.playerCoords.current);
        this.boardService.updateTileItem(leftResponse.playerCoords.init, ItemType.NONE);
        this.gameActionsService.removeAvatarCoords(leftResponse.avatar);
        const leavingPlayer = this.playerService.getPlayerList.find((player: Player) => player.name === leftResponse.name);

        if (leavingPlayer) {
            leavingPlayer.isActive = false;
            this.playerService.setPlayerList(this.playerService.getPlayerList);
        }
    }

    private processTurnData(data: turnData) {
        this.isActionMode.next(false);
        this.isTurn = true;

        this.gameActionsService.processTurnData(data);
    }

    private endTurn() {
        this.isTurn = false;
        this.gameActionsService.endTurn();
        this.isActionMode.next(false);
    }

    private kicked(kickedLog: Log) {
        const WAIT_TIME_MS = 5000;

        this.isDebug = false;
        this.endTurn();

        this.notificationService.showError(kickedLog);
        setTimeout(() => {
            this.router.navigate(['/home']);
        }, WAIT_TIME_MS);
    }

    private updateCurrentPlayer(playerName: string): void {
        this.currentPlayerName = playerName;
        const players = this.playerService.getPlayerList;
        players.forEach((player) => {
            player.isPlaying = player.name === playerName;
        });
        this.notificationService.showTurnNotification(`C'est au tour de ${playerName}`);
    }

    private handleMouseDown(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT) {
            this.handleLeftClick(clickEvent);
        }
        if (clickEvent.button === MouseButton.RIGHT) {
            this.warpRequest(clickEvent.coords);
        }
    }

    private warpRequest(coords: Coords) {
        if (this.isDebug && !this.gameActionsService.isMoving) this.socketService.emit(SocketEvent.warpPlayer, coords);
    }

    private handleLeftClick(clickEvent: TileClickEvent): void {
        if (!this.isTurn && !this.gameActionsService.isMoving) return;

        if (this.isActionMode.value) {
            this.gameActionsService.requestAction(clickEvent.coords);
        } else {
            this.gameActionsService.requestMove(clickEvent.coords);
        }
    }

    private handleMouseEnter(clickEvent: TileClickEvent): void {
        if (!this.isActionMode.value) this.gameActionsService.renderPath(clickEvent.coords);
    }

    private handleMouseLeave(): void {
        this.gameActionsService.removePath();
    }

    private gameStarted(game: GameStartResponse) {
        this.isDebug = game.isDebug;
        this.boardService.loadBoard(game.board, game.boardSize, game.gameMode);
        this.playerService.setPlayerList(game.playerList);
        this.gameActionsService.placeAvatars(game.avatarPos);
        this.router.navigate(['/game']);
        this.socketService.emit(SocketEvent.playerJoined);
    }
}
