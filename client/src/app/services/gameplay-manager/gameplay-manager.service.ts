import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board/board.service';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ClickType, DiceOption, MouseButton } from '@common/constants';
import { AvatarMoves, Coords, GameStartResponse, Player, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { concatMap, delay, from, of } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameplayManagerService implements TileInteractionService, OnDestroy {
    private readonly socketService: SocketClientService;
    private readonly boardService: BoardService;
    private readonly helper: GameplayHelperService;
    private readonly router: Router;
    private isTurn: boolean;
    private player: Player;
    private isMoving: boolean;

    private playerCoords: Record<string, Coords>;

    private validMovesArray: Coords[];
    private validMoves: Record<string, ValidMove>;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.boardService = inject(BoardService);
        this.helper = inject(GameplayHelperService);
        this.router = inject(Router);

        this.playerCoords = {} as Record<string, Coords>;
        this.validMovesArray = [];
        this.isMoving = false;

        // TEMP
        this.player = {
            name: 'Joueur Organisateur',
            avatar: 'assets',
            score: 2,
            isOrganizer: true,
            isVirtual: false,
            isReady: true,
            isPlaying: true,
            isWinner: false,
            attributes: {
                health: 4,
                attack: 6,
                defense: 5,
                speed: 15,
                maxHealth: 8,
                movement: 15,
                action: 4,
                d4: DiceOption.ATTACK,
                d6: DiceOption.DEFENSE,
            },
        };

        this.isTurn = true;

        const TEMP_WAIT_TIME_MS = 1000;
        setTimeout(() => this.socketService.emit('set-player', this.player), TEMP_WAIT_TIME_MS);

        this.configureSockets();
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        if (clickEvent.type === ClickType.DOWN) {
            this.handleMouseDown(clickEvent);
        }
        if (clickEvent.type === ClickType.ENTER) {
            this.handleMouseEnter(clickEvent);
        }
    }

    private configureSockets() {
        this.socketService.on(SocketEvent.movePlayer, (avatarMoves: AvatarMoves) => this.moveSequence(avatarMoves));
        this.socketService.on(SocketEvent.sendValidMoves, (validMoves: Record<string, ValidMove>) => this.updateValidMoves(validMoves));
        this.socketService.on(SocketEvent.startGame, (game: GameStartResponse) => this.startGame(game));
    }

    private handleMouseDown(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT && this.isTurn && !this.isMoving) {
            this.requestMove(clickEvent.coords);
        }
    }

    private handleMouseEnter(clickEvent: TileClickEvent): void {
        if (this.validMovesArray.some((move) => this.helper.isEqual(move, clickEvent.coords))) this.updatePath(clickEvent.coords);
    }

    private requestMove(coords: Coords) {
        if (this.validMovesArray.some((move) => this.helper.isEqual(move, coords))) {
            this.socketService.emit(SocketEvent.movePlayer, coords, (isValid: boolean) => {
                if (isValid) {
                    this.validMovesArray.forEach((move: Coords) => this.boardService.updateIsHighlighted(move, false));
                    this.validMovesArray = [];
                }
            });
        }
    }

    private moveSequence(avatarMoves?: AvatarMoves) {
        this.isMoving = true;
        const MOVEMENT_DELAY_MS = 150;
        if (avatarMoves) {
            from(avatarMoves.moves)
                .pipe(concatMap((move) => of(move).pipe(delay(MOVEMENT_DELAY_MS))))
                .subscribe({
                    next: (move: Coords) => {
                        this.boardService.moveAvatar(this.playerCoords[avatarMoves.avatar], move);
                        this.playerCoords[avatarMoves.avatar] = move;
                    },
                    complete: () => (this.isMoving = false),
                });
        }
    }

    private updateValidMoves(validMoves: Record<string, ValidMove>) {
        this.validMoves = validMoves;
        this.helper.getValidMovesArray(validMoves).forEach((coords: Coords) => {
            this.boardService.updateIsHighlighted(coords, true);
            this.validMovesArray.push(coords);
        });
    }

    private updatePath(coords: Coords) {
        this.reconstructPath(coords, this.validMoves).forEach((path: Coords) => {
            this.boardService.updateIsPath(path, true);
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

        return path;
    }

    private startGame(game: GameStartResponse) {
        this.boardService.loadBoard(game.board, game.boardSize, game.gameMode);
        game.avatarPos.forEach(([avatar, coords]) => this.boardService.updateAvatar(coords, avatar));
        this.router.navigate(['/game']);
    }
}
