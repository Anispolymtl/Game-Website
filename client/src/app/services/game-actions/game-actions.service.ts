import { inject, Injectable } from '@angular/core';
import { BoardService } from '@app/services//board/board.service';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { MOVEMENT_DELAY_MS } from '@common/constants';
import { AvatarMoves, AvatarWarp, Coords, TurnData, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { concatMap, delay, from, of } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameActionsService {
    isMoving: boolean;

    private _currentPath: Coords[];
    private _turnData: TurnData;
    private _validMovesArray: Coords[];
    private _avatarCoords: Record<number, Coords>;

    private socketService: SocketClientService;
    private boardService: BoardService;
    private helper: GameplayHelperService;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.boardService = inject(BoardService);
        this.helper = inject(GameplayHelperService);

        this.isMoving = false;
        this._currentPath = [];
        this._validMovesArray = [];
        this._turnData = {};
        this._avatarCoords = {} as Record<number, Coords>;
    }

    removeAvatarCoords(avatar: number): void {
        delete this._avatarCoords[avatar];
    }

    placeAvatars(avatarPos: [number, Coords][]): void {
        avatarPos.forEach(([avatar, coords]) => {
            this._avatarCoords[avatar] = coords;
            this.boardService.updateAvatar(coords, avatar);
        });
    }

    processTurnData(data: TurnData): void {
        this._turnData = data;

        if (this._turnData.moves) this.updateValidMoves(this._turnData.moves);
    }

    updateMoveAction(isActionMode: boolean): void {
        if (!isActionMode) {
            if (!this._turnData.moves) return;
            this.updateValidActions(false);
            this.updateValidMoves(this._turnData.moves);
        } else {
            this.removeValidMoves();
            this.updateValidActions(true);
        }
    }

    endTurn(): void {
        this.updateValidActions(false);
        this.removeValidMoves();
        this._validMovesArray = [];
        this._turnData = {};
    }

    requestAction(coords: Coords): void {
        if (!this._turnData.actions || !this._turnData.actions.some((validAction: Coords) => this.helper.isEqual(coords, validAction))) return;

        this.socketService.emit(SocketEvent.RequestAction, coords);
        this.updateValidActions(false);
    }

    requestMove(coords: Coords): void {
        if (this._validMovesArray.some((move) => this.helper.isEqual(move, coords))) {
            this.socketService.emit(SocketEvent.MovePlayer, coords, (isValid: boolean) => {
                if (isValid) {
                    this.removeValidMoves();
                    this._validMovesArray = [];
                }
            });
        }
    }

    moveSequence(avatarMoves?: AvatarMoves): void {
        this.isMoving = true;
        if (avatarMoves) {
            from(avatarMoves.moves)
                .pipe(concatMap((move) => of(move).pipe(delay(MOVEMENT_DELAY_MS))))
                .subscribe({
                    next: (move: Coords) => {
                        this.boardService.moveAvatar(this._avatarCoords[avatarMoves.avatar], move, avatarMoves.avatar);
                        this._avatarCoords[avatarMoves.avatar] = move;
                        this.boardService.updateIsPath(move, false);
                    },
                    complete: () => {
                        this.isMoving = false;
                    },
                });
        }
    }

    renderPath(coords: Coords): void {
        if (this._turnData.moves && this._validMovesArray.some((move) => this.helper.isEqual(move, coords))) {
            this.reconstructPath(coords, this._turnData.moves).forEach((path: Coords) => {
                this.boardService.updateIsPath(path, true);
            });
        }
    }

    removePath(): void {
        this._currentPath.forEach((path: Coords) => {
            this.boardService.updateIsPath(path, false);
        });
    }

    warpPlayer(avatarWarp: AvatarWarp): void {
        this.boardService.moveAvatar(this._avatarCoords[avatarWarp.avatar], avatarWarp.coords, avatarWarp.avatar);
        this._avatarCoords[avatarWarp.avatar] = avatarWarp.coords;

        this.removeValidMoves();
        this.updateValidActions(false);
        this._validMovesArray = [];
        this._currentPath = [];
        this._turnData = {};
    }

    private removeValidMoves(): void {
        if (!this._validMovesArray) return;
        this._validMovesArray.forEach((move: Coords) => {
            this.boardService.updateIsHighlighted(move, false);
        });

        if (!this._currentPath) return;
        this._currentPath.forEach((path: Coords) => {
            this.boardService.updateIsPath(path, false);
        });
        this._currentPath = [];
    }

    private updateValidMoves(validMoves: Record<string, ValidMove>): void {
        this._validMovesArray = [];
        this.helper.getValidMovesArray(validMoves).forEach((coords: Coords) => {
            this.boardService.updateIsHighlighted(coords, true);
            this._validMovesArray.push(coords);
        });
    }

    private updateValidActions(isAction: boolean): void {
        if (!this._turnData || !this._turnData.actions) return;

        this._turnData.actions.forEach((coords: Coords) => {
            this.boardService.updateIsAction(coords, isAction);
            this._currentPath.push(coords);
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
        this._currentPath = path;
        return path;
    }
}
