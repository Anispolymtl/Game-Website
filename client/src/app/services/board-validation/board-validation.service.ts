import { Injectable } from '@angular/core';
import { Coords } from '@app/interfaces/coords';
import { DOOR_TILES, getInitializedItemRecord, ItemType, TERRAIN_TILES, ValidBoardSizes } from '@common/constants';
import { BoardTile, GameInfo } from '@common/interfaces';

@Injectable({
    providedIn: 'root'
})
export class BoardValidationService {
    gameInfo: GameInfo;

    validityChecker = {
        terrainTileCount: 0,
        totalTiles: 0,
        terrainTilePercentage: 1,
        areAllTilesAccessible: true,
        isItemOnStructure: false,
        itemCount: getInitializedItemRecord(() => 0),
    }

    readonly directions = {
        DOWN: { x: 0, y: -1 },
        RIGHT: { x: 1, y: 0 },
        UP: { x: 0, y: 1 },
        LEFT: { x: -1, y: 0 },
    };

    isMarked: boolean[][];

    validateGame(gameInfo: GameInfo) {
        if (gameInfo.board) {
            const boardSize = ValidBoardSizes[gameInfo.size];
            this.validityChecker.totalTiles = boardSize[0] * boardSize[1];

            this.gameInfo = gameInfo;
        }
    }

    // Ask if can use non null assertion
    private runThroughBoard() {
        this.gameInfo.board!.forEach((row, y) => {
            row.forEach((tile, x) => {
                TERRAIN_TILES.includes(tile.type) ? this.handleTerrain(tile) : this.handleStructural(tile, { x, y });
            });
        });
    }

    private handleTerrain(tile: BoardTile) {
        this.validityChecker.terrainTileCount++;
        if (tile.item !== ItemType.NONE)
            this.validityChecker.itemCount[tile.item]++;
    }

    private handleStructural(tile: BoardTile, coords: Coords) {
        if (tile.item != ItemType.NONE)
            this.validityChecker.isItemOnStructure = true;

        if (DOOR_TILES.includes(tile.type))
            this.validateDoorPlacement(coords);
    }

    private validateDoorPlacement(coords: Coords) {
        let isValid = this.isSameTileTypeGroup(coords, this.directions.UP, this.directions.DOWN);
        isValid = isValid && this.isSameTileTypeGroup(coords, this.directions.RIGHT, this.directions.LEFT);
        return isValid && !this.isSameTileTypeGroup(coords, this.directions.UP, this.directions.RIGHT);
    }

    // Ask abt this for code quality
    private isSameTileTypeGroup(coords: Coords, direction1: Coords, direction2: Coords) {
        const newCoords1 = this.getNewCoords(coords, direction1);
        const newCoords2 = this.getNewCoords(coords, direction2);

        if (newCoords1 && newCoords2) {
            const type1 = this.gameInfo.board![newCoords1.y][newCoords1.x].type;
            const type2 = this.gameInfo.board![newCoords2.y][newCoords2.x].type;

            return TERRAIN_TILES.includes(type1) === TERRAIN_TILES.includes(type2);
        }

        return false;
    }

    private dfs(coords: Coords) {
        this.isMarked[coords.y][coords.x] = true;

        for (const direction of Object.values(this.directions)) {
            const newCoords = this.getNewCoords(coords, direction);
            if (newCoords && this.isTileDfs(newCoords)) {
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
