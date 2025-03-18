import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board/board.service';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ClickType, MouseButton } from '@common/constants';
import { AvatarMoves, AvatarWarp, Coords, GameStartResponse, Log, turnData, UpdateTileTypeResponse, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, concatMap, delay, from, of } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameplayManagerService implements TileInteractionService {
    isTurn: boolean;
    currentPlayerName: string;

    private readonly playerService: PlayerService;
    private readonly errorPopupService: ErrorPopupService;
    private readonly socketService: SocketClientService;
    private readonly boardService: BoardService;
    private readonly errorService: ErrorPopupService;
    private readonly helper: GameplayHelperService;
    private readonly router: Router;

    private isActionMode: BehaviorSubject<boolean>;
    private isMoving: boolean;
    private isDebug: boolean;

    private playerCoords: Record<string, Coords>;
    private currentPath: Coords[];
    private validMovesArray: Coords[];
    private turnData: turnData;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.boardService = inject(BoardService);
        this.errorService = inject(ErrorPopupService);
        this.helper = inject(GameplayHelperService);
        this.router = inject(Router);
        this.playerService = inject(PlayerService);
        this.errorPopupService = inject(ErrorPopupService);

        this.isActionMode = new BehaviorSubject<boolean>(false);

        this.playerCoords = {} as Record<string, Coords>;
        this.validMovesArray = [];
        this.isMoving = false;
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
            this.updateMoveAction();
        }
    }

    endTurnRequest() {
        if (this.isTurn) {
            this.socketService.emit(SocketEvent.endTurn);
        }
    }

    enableDebug() {
        if (this.playerService.getPlayer.isOrganizer) {
            this.isDebug = !this.isDebug;
        }
    }

    private configureSockets() {
        this.socketService.on(SocketEvent.updateTileType, (res: UpdateTileTypeResponse) => this.boardService.updateTileType(res.coords, res.type));
        this.socketService.on(SocketEvent.movePlayer, (avatarMoves: AvatarMoves) => this.moveSequence(avatarMoves));
        this.socketService.on(SocketEvent.sendTurnData, (data: turnData) => this.processTurnData(data));
        this.socketService.on(SocketEvent.startGame, (game: GameStartResponse) => this.gameStarted(game));
        this.socketService.on(SocketEvent.endTurn, () => this.endTurn());
        this.socketService.on(SocketEvent.kickedFromGame, (kickedLog: Log) => this.kicked(kickedLog));
        this.socketService.on(SocketEvent.warpPlayer, (avatarWarp: AvatarWarp) => this.warpPlayer(avatarWarp));
        this.socketService.on(SocketEvent.nextTurn, (playerName: string) => this.updateCurrentPlayer(playerName));
    }

    private updateMoveAction() {
        if (!this.isActionMode.value) {
            if (!this.turnData.moves) return;
            this.updateValidActions(false);
            this.updateValidMoves(this.turnData.moves);
        } else {
            this.removeValidMoves();
            this.updateValidActions(true);
        }
    }

    private processTurnData(data: turnData) {
        this.turnData = data;
        this.isActionMode.next(false);
        this.isTurn = true;

        if (this.turnData.moves) this.updateValidMoves(this.turnData.moves);
    }

    private endTurn() {
        this.isTurn = false;
        this.updateValidActions(false);
        this.removeValidMoves();
        this.validMovesArray = [];
        this.turnData = {};
        this.isActionMode.next(false);
    }

    private kicked(kickedLog: Log) {
        const WAIT_TIME_MS = 5000;

        this.isDebug = false;
        this.endTurn();

        this.errorService.showError(kickedLog);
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
        this.errorPopupService.showTurnNotification(`C'est au tour de ${playerName}`);
    }

    private handleMouseDown(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT) {
            this.handleLeftClick(clickEvent);
        } if (clickEvent.button === MouseButton.RIGHT) {
            this.warpRequest(clickEvent.coords);
        }
    }

    private warpRequest(coords: Coords) {
        if (this.isDebug) this.socketService.emit(SocketEvent.warpPlayer, coords);
    }

    private handleLeftClick(clickEvent: TileClickEvent): void {
        if (!this.isTurn && !this.isMoving) return;

        if (this.isActionMode.value) {
            this.requestAction(clickEvent.coords);
        } else {
            this.requestMove(clickEvent.coords);
        }
    }

    private handleMouseEnter(clickEvent: TileClickEvent): void {
        if (!this.isActionMode.value && this.validMovesArray.some((move) => this.helper.isEqual(move, clickEvent.coords)))
            this.updatePath(clickEvent.coords, true);
    }

    private handleMouseLeave(clickEvent: TileClickEvent): void {
        if (this.validMovesArray.some((move) => this.helper.isEqual(move, clickEvent.coords))) this.updatePath(clickEvent.coords, false);
    }

    private requestAction(coords: Coords): void {
        if (!this.turnData.actions || !this.turnData.actions.some((validAction: Coords) => this.helper.isEqual(coords, validAction))) return;

        this.socketService.emit(SocketEvent.requestAction, coords);
        this.updateValidActions(false);
    }

    private requestMove(coords: Coords): void {
        if (this.validMovesArray.some((move) => this.helper.isEqual(move, coords))) {
            this.socketService.emit(SocketEvent.movePlayer, coords, (isValid: boolean) => {
                if (isValid) {
                    this.removeValidMoves();
                    this.validMovesArray = [];
                }
            });
        }
    }

    private moveSequence(avatarMoves?: AvatarMoves): void {
        const MOVEMENT_DELAY_MS = 150;

        this.isMoving = true;
        if (avatarMoves) {
            from(avatarMoves.moves)
                .pipe(concatMap((move) => of(move).pipe(delay(MOVEMENT_DELAY_MS))))
                .subscribe({
                    next: (move: Coords) => {
                        this.boardService.moveAvatar(this.playerCoords[avatarMoves.avatar], move, avatarMoves.avatar);
                        this.playerCoords[avatarMoves.avatar] = move;
                        this.boardService.updateIsPath(move, false);
                    },
                    complete: () => (this.isMoving = false),
                });
        }
    }

    private warpPlayer(avatarWarp: AvatarWarp) {
        this.boardService.moveAvatar(this.playerCoords[avatarWarp.avatar], avatarWarp.coords, avatarWarp.avatar);
        this.playerCoords[avatarWarp.avatar] = avatarWarp.coords;

        this.removeValidMoves();
        this.updateValidActions(false);
        this.validMovesArray = [];
        this.currentPath = [];
        this.turnData = {};
    }

    private removeValidMoves(): void {
        if (!this.validMovesArray) return;
        this.validMovesArray.forEach((move: Coords) => {
            this.boardService.updateIsHighlighted(move, false);
        });

        if (!this.currentPath) return;
        this.currentPath.forEach((path: Coords) => {
            this.boardService.updateIsPath(path, false);
        });
        this.currentPath = [];
    }

    private updateValidMoves(validMoves: Record<string, ValidMove>): void {
        this.validMovesArray = [];
        this.helper.getValidMovesArray(validMoves).forEach((coords: Coords) => {
            this.boardService.updateIsHighlighted(coords, true);
            this.validMovesArray.push(coords);
        });
    }

    private updateValidActions(isAction: boolean) {
        if (!this.turnData || !this.turnData.actions) return;

        this.turnData.actions.forEach((coords: Coords) => {
            this.boardService.updateIsAction(coords, isAction);
        });
    }

    private updatePath(coords: Coords, isPath: boolean) {
        if (!this.turnData.moves) return;

        this.reconstructPath(coords, this.turnData.moves).forEach((path: Coords) => {
            this.boardService.updateIsPath(path, isPath);
        });
    }

    private reconstructPath(end: Coords, validMoves: Record<string, ValidMove>): Coords[] {
        const path: Coords[] = [];
        let validMove = validMoves[this.helper.toString(end)];

        while (validMove) {
            path.push(validMove.coords);
            if (validMove.previous) validMove = validMoves[this.helper.toString(validMove.previous)];
            else break;
        }
        this.currentPath = path;
        return path;
    }

    private gameStarted(game: GameStartResponse) {
        this.isDebug = game.isDebug;
        this.boardService.loadBoard(game.board, game.boardSize, game.gameMode);
        game.avatarPos.forEach(([avatar, coords]) => {
            this.playerCoords[avatar] = coords;
            this.boardService.updateAvatar(coords, avatar);
        });
        this.router.navigate(['/game']);
        this.socketService.emit(SocketEvent.playerJoined);
    }
}
