import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board/board.service';
import { GameActionsService } from '@app/services/game-actions/game-actions.service';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { ImageService } from '@app/services/image/image.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { TilePopupService } from '@app/services/tile-popup/tile-popup.service';
import { ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE, TILE_TYPE_DESCRIPTIONS, TILE_TYPE_TITLE, WAIT_TIME_MS } from '@common/constants';
import { ClickType, ItemType, MouseButton, TileType } from '@common/enums';
import {
    AvatarMoves,
    AvatarWarp,
    Coords,
    GameStartResponse,
    ItemPickedUpResponse,
    Log,
    Player,
    PlayerLeftResponse,
    TurnData,
    UpdateTileTypeResponse,
} from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameplayManagerService implements TileInteractionService {
    isTurn: boolean;
    currentPlayerName: string;

    isDebug: boolean;

    private _isActionMode: BehaviorSubject<boolean>;

    private readonly playerService: PlayerService;
    private readonly socketService: SocketClientService;
    private readonly boardService: BoardService;
    private readonly notificationService: NotificationPopupService;
    private readonly gameActionsService: GameActionsService;
    private readonly router: Router;
    private readonly popupService: TilePopupService;
    private readonly imageService: ImageService;
    private readonly gameLogService: GameLogService;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.boardService = inject(BoardService);
        this.notificationService = inject(NotificationPopupService);
        this.router = inject(Router);
        this.playerService = inject(PlayerService);
        this.gameActionsService = inject(GameActionsService);
        this.imageService = inject(ImageService);
        this.popupService = inject(TilePopupService);
        this.gameLogService = inject(GameLogService);

        this._isActionMode = new BehaviorSubject<boolean>(false);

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
            this.handleMouseLeave(clickEvent);
        }
    }

    leaveGame(): void {
        this.socketService.emit(SocketEvent.LeaveRoom);
        this.isDebug = false;
        this.router.navigate(['/home']);
    }

    startGame(): void {
        this.isDebug = false;
        this.socketService.emit(SocketEvent.StartGame, this.isDebug);
    }

    getActionModeObservable(): Observable<boolean> {
        return this._isActionMode.asObservable();
    }

    updateActionMode(): void {
        if (this.isTurn) {
            this._isActionMode.next(!this._isActionMode.value);
            this.gameActionsService.updateMoveAction(this._isActionMode.value);
        }
    }

    endTurnRequest(): void {
        if (this.isTurn) {
            this.socketService.emit(SocketEvent.EndTurn);
        }
    }

    toggleDebugMode(): void {
        if (this.playerService.getPlayer.isOrganizer) {
            this.socketService.emit(SocketEvent.UpdateDebugMode, !this.isDebug);
        }
    }

    private configureSockets(): void {
        this.socketService.on(SocketEvent.UpdateTileType, (res: UpdateTileTypeResponse) => this.boardService.updateTileType(res.coords, res.type));
        this.socketService.on(SocketEvent.MovePlayer, (avatarMoves: AvatarMoves) => this.gameActionsService.moveSequence(avatarMoves));
        this.socketService.on(SocketEvent.SendTurnData, (data: TurnData) => this.processturnData(data));
        this.socketService.on(SocketEvent.StartGame, (game: GameStartResponse) => this.gameStarted(game));
        this.socketService.on(SocketEvent.EndTurn, () => this.endTurn());
        this.socketService.on(SocketEvent.EndGame, (endGameLog: Log) => this.endGame(endGameLog));
        this.socketService.on(SocketEvent.KickedFromGame, (kickedLog: Log) => this.kicked(kickedLog));
        this.socketService.on(SocketEvent.WarpPlayer, (avatarWarp: AvatarWarp) => this.gameActionsService.warpPlayer(avatarWarp));
        this.socketService.on(SocketEvent.NextTurn, (playerName: string) => this.updateCurrentPlayer(playerName));
        this.socketService.on(SocketEvent.UpdateDebugMode, (isDebug: boolean) => (this.isDebug = isDebug));
        this.socketService.on(SocketEvent.PlayerLeft, (leftResponse: PlayerLeftResponse) => this.removePlayer(leftResponse));
        this.socketService.on(SocketEvent.CtfError, (errorLog: Log) => {
            this.notificationService.showError(errorLog);
        });
        this.socketService.on(SocketEvent.ItemRemoved, (coords: Coords) => this.boardService.updateTileItem(coords, ItemType.NONE));
        this.socketService.on(SocketEvent.ItemAdded, (item: ItemPickedUpResponse) => this.boardService.updateTileItem(item.coords, item.type));
    }

    private removePlayer(leftResponse: PlayerLeftResponse): void {
        this.boardService.removeAvatar(leftResponse.playerCoords.current);
        if (!leftResponse.hasItems) {
            this.boardService.updateTileItem(leftResponse.playerCoords.init, ItemType.NONE);
        }
        this.gameActionsService.removeAvatarCoords(leftResponse.avatar);
        const leavingPlayer = this.playerService.getPlayerList.find((player: Player) => player.name === leftResponse.name);

        if (leavingPlayer) {
            leavingPlayer.isActive = false;
            this.playerService.setPlayerList(this.playerService.getPlayerList);
        }
    }

    private processturnData(data: TurnData): void {
        this._isActionMode.next(false);
        this.isTurn = true;

        this.gameActionsService.processTurnData(data);
    }

    private endTurn(): void {
        this.isTurn = false;
        this.gameActionsService.endTurn();
        this._isActionMode.next(false);
    }

    private kicked(kickedLog: Log): void {
        this.isDebug = false;
        this.endTurn();

        this.notificationService.showError(kickedLog);
        setTimeout(() => {
            if (this.router.url.includes('/game')) {
                this.notificationService.clearError();
                this.router.navigate(['/home']);
            }
        }, WAIT_TIME_MS);
    }

    private endGame(endGameLog: Log): void {
        this.isDebug = false;
        this.endTurn();

        this.notificationService.showEndGame(endGameLog);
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
            this.handleRightClick(clickEvent);
        }
    }

    private handleRightClick(clickEvent: TileClickEvent): void {
        if (this.isDebug) this.warpRequest(clickEvent.coords);
        else this.handlePopup(clickEvent);
    }

    private handlePopup(clickEvent: TileClickEvent): void {
        const avatar = this.boardService.getTileAvatar(clickEvent.coords);
        const item = this.boardService.getTileItem(clickEvent.coords);

        if (avatar !== undefined) this.updateAvatarPopup(avatar);
        else if (item !== ItemType.NONE) this.updateItemPopup(item);
        else this.updateTilePopup(this.boardService.getTileType(clickEvent.coords));

        this.boardService.updateIsPopup(clickEvent.coords, true);
    }

    private updateAvatarPopup(avatar: number): void {
        const avatarPlayer = this.playerService.getPlayerList.find((player: Player) => player.avatar === avatar);
        if (avatarPlayer) {
            this.popupService.setPopup(avatarPlayer.name, null, this.imageService.getAvatarImage(avatar));
        }
    }

    private updateItemPopup(item: ItemType): void {
        this.popupService.setPopup(ITEM_TYPE_TITLE[item], ITEM_TYPE_DESCRIPTIONS[item], null);
    }

    private updateTilePopup(type: TileType): void {
        this.popupService.setPopup(TILE_TYPE_TITLE[type], TILE_TYPE_DESCRIPTIONS[type], null);
    }

    private warpRequest(coords: Coords): void {
        if (!this.gameActionsService.isMoving && this.isDebug) this.socketService.emit(SocketEvent.WarpPlayer, coords);
    }

    private handleLeftClick(clickEvent: TileClickEvent): void {
        if (!this.isTurn && !this.gameActionsService.isMoving) return;

        if (this._isActionMode.value) {
            this.gameActionsService.requestAction(clickEvent.coords);
        } else {
            this.gameActionsService.requestMove(clickEvent.coords);
        }
    }

    private handleMouseEnter(clickEvent: TileClickEvent): void {
        if (!this._isActionMode.value) this.gameActionsService.renderPath(clickEvent.coords);
    }

    private handleMouseLeave(clickEvent: TileClickEvent): void {
        this.boardService.updateIsPopup(clickEvent.coords, false);
        this.gameActionsService.removePath();
    }

    private gameStarted(game: GameStartResponse) {
        this.isDebug = game.isDebug;
        this.boardService.loadBoard(game.board, game.boardSize, game.gameMode);
        this.playerService.setPlayerList(game.playerList);
        this.gameActionsService.placeAvatars(game.avatarPos);
        this.gameLogService.resetLogs();
        this.router.navigate(['/game']);
        this.socketService.emit(SocketEvent.PlayerJoined);
    }
}
