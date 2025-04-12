import { Injectable } from '@angular/core';
import { BoardService } from '@app/services//board/board.service';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { AvatarMoves, AvatarWarp, Coords, TurnData, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { concatMap, delay, from, of } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameActionsService {
    isMoving: boolean;

    private currentPath: Coords[];
    private TurnData: TurnData;
    private validMovesArray: Coords[];
    private avatarCoords: Record<number, Coords>;

    constructor(
        private socketService: SocketClientService,
        private boardService: BoardService,
        private helper: GameplayHelperService,
    ) {
        this.isMoving = false;
        this.currentPath = [];
        this.validMovesArray = [];
        this.TurnData = {};
        this.avatarCoords = {} as Record<number, Coords>;
    }

    removeAvatarCoords(avatar: number): void {
        delete this.avatarCoords[avatar];
    }

    placeAvatars(avatarPos: [number, Coords][]): void {
        avatarPos.forEach(([avatar, coords]) => {
            this.avatarCoords[avatar] = coords;
            this.boardService.updateAvatar(coords, avatar);
        });
    }

    processTurnData(data: TurnData): void {
        this.TurnData = data;

        if (this.TurnData.moves) this.updateValidMoves(this.TurnData.moves);
    }

    updateMoveAction(isActionMode: boolean): void {
        if (!isActionMode) {
            if (!this.TurnData.moves) return;
            this.updateValidActions(false);
            this.updateValidMoves(this.TurnData.moves);
        } else {
            this.removeValidMoves();
            this.updateValidActions(true);
        }
    }

    endTurn(): void {
        this.updateValidActions(false);
        this.removeValidMoves();
        this.validMovesArray = [];
        this.TurnData = {};
    }

    requestAction(coords: Coords): void {
        if (!this.TurnData.actions || !this.TurnData.actions.some((validAction: Coords) => this.helper.isEqual(coords, validAction))) return;

        this.socketService.emit(SocketEvent.requestAction, coords);
        this.updateValidActions(false);
    }

    requestMove(coords: Coords): void {
        if (this.validMovesArray.some((move) => this.helper.isEqual(move, coords))) {
            this.socketService.emit(SocketEvent.movePlayer, coords, (isValid: boolean) => {
                if (isValid) {
                    this.removeValidMoves();
                    this.validMovesArray = [];
                }
            });
        }
    }

    moveSequence(avatarMoves?: AvatarMoves): void {
        const MOVEMENT_DELAY_MS = 150;

        this.isMoving = true;
        if (avatarMoves) {
            from(avatarMoves.moves)
                .pipe(concatMap((move) => of(move).pipe(delay(MOVEMENT_DELAY_MS))))
                .subscribe({
                    next: (move: Coords) => {
                        this.boardService.moveAvatar(this.avatarCoords[avatarMoves.avatar], move, avatarMoves.avatar);
                        this.avatarCoords[avatarMoves.avatar] = move;
                        this.boardService.updateIsPath(move, false);
                    },
                    complete: () => {
                        this.isMoving = false;
                    },
                });
        }
    }

    renderPath(coords: Coords): void {
        if (this.TurnData.moves && this.validMovesArray.some((move) => this.helper.isEqual(move, coords))) {
            this.reconstructPath(coords, this.TurnData.moves).forEach((path: Coords) => {
                this.boardService.updateIsPath(path, true);
            });
        }
    }

    removePath(): void {
        this.currentPath.forEach((path: Coords) => {
            this.boardService.updateIsPath(path, false);
        });
    }

    warpPlayer(avatarWarp: AvatarWarp): void {
        this.boardService.moveAvatar(this.avatarCoords[avatarWarp.avatar], avatarWarp.coords, avatarWarp.avatar);
        this.avatarCoords[avatarWarp.avatar] = avatarWarp.coords;

        this.removeValidMoves();
        this.updateValidActions(false);
        this.validMovesArray = [];
        this.currentPath = [];
        this.TurnData = {};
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

    private updateValidActions(isAction: boolean): void {
        if (!this.TurnData || !this.TurnData.actions) return;

        this.TurnData.actions.forEach((coords: Coords) => {
            this.boardService.updateIsAction(coords, isAction);
            this.currentPath.push(coords);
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
}
