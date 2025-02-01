import { Injectable } from '@angular/core';
import { Coords } from '@app/interfaces/coords';
import { DOOR_TILES, getInitializedItemRecord, ItemType, TERRAIN_TILES, TileType, ValidBoardSizes } from '@common/constants';
import { BoardTile, GameInfo, ValidityChecker } from '@common/interfaces';

@Injectable({
    providedIn: 'root'
})
export class BoardValidationService {
    private gameInfo: GameInfo;

    private tileSet: Set<BoardTile>;

    private checker: ValidityChecker;

    readonly directions = {
        DOWN: { x: 0, y: -1 },
        RIGHT: { x: 1, y: 0 },
        UP: { x: 0, y: 1 },
        LEFT: { x: -1, y: 0 },
    };

    validateGame(gameInfo: GameInfo) {
        if (gameInfo.board) {
            this.initializeValidityChecker();

            const boardSize = ValidBoardSizes[gameInfo.size];
            this.checker.totalTiles = boardSize[0] * boardSize[1];

            this.gameInfo = gameInfo;
            this.runThroughBoard();

            this.validateTileAccessibility();
        }

        return this.checker.areAllTilesAccessible && this.checker.invalidDoors.length === 0 && !this.checker.isItemOnStructure;
    }

    private initializeValidityChecker() {
        this.tileSet = new Set<BoardTile>();

        this.checker = {
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 0,
            terrainTilePercentage: 1,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: getInitializedItemRecord(() => 0),
        }
    }

    private getBoardTile(coords: Coords) {
        return this.gameInfo.board![coords.y][coords.x];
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
        this.checker.terrainTileCount++;
        if (tile.item !== ItemType.NONE)
            this.checker.itemCount[tile.item]++;
    }

    private handleStructural(tile: BoardTile, coords: Coords) {
        if (tile.item != ItemType.NONE)
            this.checker.isItemOnStructure = true;

        if (DOOR_TILES.includes(tile.type) && !this.isValidDoorPlacement(coords))
            this.checker.invalidDoors.push(coords);
    }

    private isValidDoorPlacement(coords: Coords) {
        let isValid = this.isValidDoorTileGroup(coords, this.directions.UP, this.directions.DOWN);
        isValid = isValid && this.isValidDoorTileGroup(coords, this.directions.RIGHT, this.directions.LEFT);
        return isValid && !this.isValidDoorTileGroup(coords, this.directions.UP, this.directions.RIGHT);
    }

    // Ask abt this for code quality
    private isValidDoorTileGroup(coords: Coords, direction1: Coords, direction2: Coords) {
        let isValid = false;

        const newCoords1 = this.getNewCoords(coords, direction1);
        const newCoords2 = this.getNewCoords(coords, direction2);

        if (newCoords1 && newCoords2) {
            const type1 = this.gameInfo.board![newCoords1.y][newCoords1.x].type;
            const type2 = this.gameInfo.board![newCoords2.y][newCoords2.x].type;

            isValid = TERRAIN_TILES.includes(type1) && TERRAIN_TILES.includes(type2);
            isValid = isValid || TileType.WALL === type1 && TileType.WALL === type2;
        } else
            isValid = false;

        return isValid;
    }

    private dfs(coords: Coords) {
        this.tileSet.add(this.getBoardTile(coords));

        for (const direction of Object.values(this.directions)) {
            const newCoords = this.getNewCoords(coords, direction);
            if (newCoords && this.isTileDfs(newCoords)) {
                this.dfs({ x: newCoords.x, y: newCoords.y });
            }
        }
    }

    private isTileDfs(coords: Coords): boolean {
        const tile = this.getBoardTile(coords);
        return !this.tileSet.has(tile) && TERRAIN_TILES.includes(tile.type);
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

    private validateTileAccessibility() {
        const initCoords = this.findTerrainTile()
        if (initCoords) {
            this.dfs(initCoords);

            this.checker.areAllTilesAccessible = this.checker.terrainTileCount === this.tileSet.size;
        } else
            this.checker.areAllTilesAccessible = true;
    }

    private findTerrainTile(): Coords | null {
        let terrainTile: Coords | null = null;

        this.gameInfo.board!.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (TERRAIN_TILES.includes(tile.type))
                    terrainTile = { x, y };
            });
        });

        return terrainTile;
    }
}
