import { Injectable } from '@angular/core';
import { Coords } from '@app/interfaces/coords';
import { TERRAIN_TILES, ValidBoardSizes } from '@common/constants';
import { GameInfo } from '@common/interfaces';

@Injectable({
    providedIn: 'root'
})
export class BoardValidationService {
    gameInfo: GameInfo;

    readonly directions: Coords[] = [
        { x: 0, y: -1 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: -1, y: 0 },
    ];

    isMarked: boolean[][];

    validateGame(gameInfo: GameInfo) {
        if (gameInfo.board) {
            this.gameInfo = gameInfo;
        }
    }

    // Ask if can use non null assertion
    private dfs(coords: Coords) {
        for (const direction of this.directions) {
            const newCoords = this.getNewCoords(coords, direction);
            if (newCoords && this.isTileDfs(newCoords)) {
                this.isMarked[newCoords.y][newCoords.x] = true;
                this.dfs({ x: newCoords.x, y: newCoords.y });
            }
        }
    }

    private isTileDfs(coords: Coords): boolean {
        return !this.isMarked[coords.y][coords.x] && TERRAIN_TILES.includes(this.gameInfo.board![coords.y][coords.x].type);
    }

    private getNewCoords(coords: Coords, direction: Coords): Coords | null {
        const newX = coords.x + direction.x;
        const newY = coords.y + direction.y;

        return this.isValidCoord({ x: newX, y: newY }) ? { x: newX, y: newY } : null;
    }

    private isValidCoord(coords: Coords) {
        const size = ValidBoardSizes[this.gameInfo.size];
        return (coords.x >= 0 && coords.x < size[0]) && (coords.y >= 0 && coords.y < size[0]);
    }

    private initializeIsMarked() {
        this.isMarked = Array.from({ length: ValidBoardSizes[this.gameInfo.size][1] }, () =>
            Array.from({ length: ValidBoardSizes[this.gameInfo.size][0] }, () => {
                return false;
            })
        );
    }
}
