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
import { AvatarMoves, Coords, GameStartResponse, Log, turnData, UpdateTileTypeResponse, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject, concatMap, delay, from, of } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameplayManagerService implements TileInteractionService {
    currentPlayerName: string;
    private readonly socketService: SocketClientService;
    private readonly boardService: BoardService;
    private readonly errorService: ErrorPopupService;
    private readonly helper: GameplayHelperService;
    private readonly router: Router;
    private readonly playerService: PlayerService;
    private readonly errorPopupService: ErrorPopupService;
    private isTurn: boolean;

    private isActionMode: BehaviorSubject<boolean>;
    private isMoving: boolean;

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

    startGame(): void {
        this.socketService.emit(SocketEvent.startGame);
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

    private configureSockets() {
        this.socketService.on(SocketEvent.updateTileType, (res: UpdateTileTypeResponse) => this.boardService.updateTileType(res.coords, res.type));
        this.socketService.on(SocketEvent.movePlayer, (avatarMoves: AvatarMoves) => this.moveSequence(avatarMoves));
        this.socketService.on(SocketEvent.sendTurnData, (data: turnData) => this.processTurnData(data));
        this.socketService.on(SocketEvent.startGame, (game: GameStartResponse) => this.gameStarted(game));
        this.socketService.on(SocketEvent.endTurn, () => this.endTurn());
        this.socketService.on(SocketEvent.kickedFromGame, () => this.kicked());
        this.socketService.on(SocketEvent.beginTurn, (playerName: string) => {
            this.currentPlayerName = playerName;
            this.updateCurrentPlayer(playerName);
            this.errorPopupService.showTurnNotification(`C'est au tour de ${playerName}`);
            // console.log('begin turn', playerName);
        });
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

    private kicked() {
        const WAIT_TIME_MS = 5000;

        this.endTurn();

        const log: Log = {
            title: "Vous serez redirigé à la page d'acceuil,",
            errors: ['il ne reste pas assez de joueurs pour continuer la partie'],
        };

        this.errorService.showError(log);
        setTimeout(() => {
            this.router.navigate(['/home']);
        }, WAIT_TIME_MS);
    }

    private updateCurrentPlayer(playerName: string): void {
        const players = this.playerService.getPlayerList;
        players.forEach((player) => {
            player.isPlaying = player.name === playerName;
        });
    }

    private handleMouseDown(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT) {
            this.handleLeftClick(clickEvent);
        }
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
                        this.boardService.moveAvatar(this.playerCoords[avatarMoves.avatar], move);
                        this.playerCoords[avatarMoves.avatar] = move;
                        this.boardService.updateIsPath(move, false);
                    },
                    complete: () => (this.isMoving = false),
                });
        }
    }

    private removeValidMoves(): void {
        this.validMovesArray.forEach((move: Coords) => {
            this.boardService.updateIsHighlighted(move, false);
        });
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
        if (!this.turnData.actions) return;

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
        this.boardService.loadBoard(game.board, game.boardSize, game.gameMode);
        game.avatarPos.forEach(([avatar, coords]) => {
            this.playerCoords[avatar] = coords;
            this.boardService.updateAvatar(coords, avatar);
        });
        this.router.navigate(['/game']);
        this.socketService.emit(SocketEvent.playerJoined);
    }
}
