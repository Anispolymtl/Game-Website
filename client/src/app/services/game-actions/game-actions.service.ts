
import { Injectable } from '@angular/core';
import { BoardService } from '@app/services//board/board.service';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
//import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
//import { ItemType } from '@common/constants';
import { AvatarMoves, AvatarWarp, Coords, turnData, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { concatMap, delay, from, of } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameActionsService {
    isMoving: boolean;

    private currentPath: Coords[];
    private turnData: turnData;
    private validMovesArray: Coords[];
    private avatarCoords: Record<number, Coords>;

    constructor(
        private socketService: SocketClientService,
        private boardService: BoardService,
        private helper: GameplayHelperService,
        //private inventoryService: PlayerInventoryService
    ) {
        this.isMoving = false;
        this.currentPath = [];
        this.validMovesArray = [];
        this.turnData = {};
        this.avatarCoords = {} as Record<number, Coords>;
    }

    removeAvatarCoords(avatar: number) {
        delete this.avatarCoords[avatar];
    }

    placeAvatars(avatarPos: [number, Coords][]) {
        avatarPos.forEach(([avatar, coords]) => {
            this.avatarCoords[avatar] = coords;
            this.boardService.updateAvatar(coords, avatar);
        });
    }

    processTurnData(data: turnData) {
        this.turnData = data;

        if (this.turnData.moves) this.updateValidMoves(this.turnData.moves);
    }

    updateMoveAction(isActionMode: boolean) {
        if (!isActionMode) {
            if (!this.turnData.moves) return;
            this.updateValidActions(false);
            this.updateValidMoves(this.turnData.moves);
        } else {
            this.removeValidMoves();
            this.updateValidActions(true);
        }
    }

    endTurn() {
        this.updateValidActions(false);
        this.removeValidMoves();
        this.validMovesArray = [];
        this.turnData = {};
    }

    requestAction(coords: Coords): void {
        if (!this.turnData.actions || !this.turnData.actions.some((validAction: Coords) => this.helper.isEqual(coords, validAction))) return;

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

                        // const tileItem = this.boardService.getTileItem(move);
                        // if (tileItem !== ItemType.NONE) {
                        //     // Try to add the item to inventory
                        //     //if (this.inventoryService.addItem(tileItem)) {
                        //     // Only if successful, remove from board and emit event
                        //     //this.boardService.updateTileItem(move, ItemType.NONE);
                        //     console.log('Sending requestItemPickup event:');
                        //     this.socketService.emit(SocketEvent.requestItemPickup, {
                        //         coords: move,
                        //         playerId: this.socketService.getClientId
                        //     });
                        //     //}
                        // }
                    },
                    complete: () => {
                        this.isMoving = false;
                    },
                });
        }
    }

    renderPath(coords: Coords) {
        if (this.turnData.moves && this.validMovesArray.some((move) => this.helper.isEqual(move, coords))) {
            this.reconstructPath(coords, this.turnData.moves).forEach((path: Coords) => {
                this.boardService.updateIsPath(path, true);
            });
        }
    }

    removePath() {
        this.currentPath.forEach((path: Coords) => {
            this.boardService.updateIsPath(path, false);
        });
    }

    warpPlayer(avatarWarp: AvatarWarp) {
        this.boardService.moveAvatar(this.avatarCoords[avatarWarp.avatar], avatarWarp.coords, avatarWarp.avatar);
        this.avatarCoords[avatarWarp.avatar] = avatarWarp.coords;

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
