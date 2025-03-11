import { inject, Injectable, OnDestroy } from '@angular/core';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board/board.service';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ClickType, MouseButton } from '@common/constants';
import { AvatarMoves, Coords, Player, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { concatMap, delay, from, of } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameplayManagerService implements TileInteractionService, OnDestroy {
    private readonly socketService: SocketClientService;
    private readonly boardService: BoardService;
    private readonly helper: GameplayHelperService;
    private isTurn: boolean;
    private player: Player;
    private isMoving: boolean;

    private playerCoords: Record<string, Coords>;

    private validMovesArray: Coords[];
    // private validMoves: Record<string, ValidMove>;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.boardService = inject(BoardService);
        this.helper = inject(GameplayHelperService);

        this.playerCoords = {} as Record<string, Coords>;
        this.validMovesArray = [];
        this.isMoving = false;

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
                d4: 'Attack',
                d6: 'Defense',
            },
        };

        this.playerCoords[this.player.avatar] = { x: 4, y: 4 };

        this.isTurn = true;

        // TEMP
        const TEMP_WAIT_TIME_MS = 3000;
        setTimeout(() => this.socketService.emit('set-player', this.player), TEMP_WAIT_TIME_MS);

        this.configureSockets();
    }

    configureSockets() {
        this.socketService.on(SocketEvent.movePlayer, this.moveSequenceListener);
        this.socketService.on(SocketEvent.sendValidMoves, this.updateValidMovesListener);
    }

    ngOnDestroy(): void {
        this.socketService.off(SocketEvent.movePlayer, this.moveSequenceListener);
        this.socketService.off(SocketEvent.sendValidMoves, this.updateValidMovesListener);
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        if (clickEvent.type === ClickType.DOWN) {
            this.handleMouseDown(clickEvent);
        }
    }

    private configureSockets() {
        this.socketService.on(SocketEvent.movePlayer, (avatarMoves: AvatarMoves) => this.moveSequence(avatarMoves));
        this.socketService.on(SocketEvent.sendValidMoves, (validMoves: Record<string, ValidMove>) => this.updateValidMoves(validMoves));
    }

    private handleMouseDown(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT && this.isTurn && !this.isMoving) {
            this.requestMove(clickEvent.coords);
        }
    }

    private requestMove(coords: Coords) {
        if (this.validMovesArray.some((move) => move.x === coords.x && move.y === coords.y)) {
            this.socketService.emit(SocketEvent.movePlayer, coords, (isValid: boolean) => {
                if (isValid) {
                    this.validMovesArray.forEach((move: Coords) => this.boardService.updateIsHighlighted(move, false));
                    this.validMovesArray = [];
                }
            });
        }
    }

    private moveSequenceListener = (avatarMoves?: AvatarMoves) => this.moveSequence(avatarMoves);
    private updateValidMovesListener = (validMoves?: Record<string, ValidMove>) => this.updateValidMoves(validMoves);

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

    private updateValidMoves(validMoves?: Record<string, ValidMove>) {
        if (validMoves) {
            this.helper.getValidMovesArray(validMoves).forEach((coords: Coords) => {
                this.boardService.updateIsHighlighted(coords, true);
                this.validMovesArray.push(coords);
            });
        }
    }
}
