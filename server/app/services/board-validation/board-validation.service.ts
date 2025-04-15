import { DIRECTIONS } from '@app-server/constants/constants';
import { BoardTileDto } from '@app-server/model/dto/board-tile.dto';
import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { BoardValidationLoggerService } from '@app-server/services/board-validation-logger/board-validation-logger.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import {
    DOOR_TILES,
    GAMEPLAY_ITEMS,
    GAME_SIZE_CONFIG,
    TERRAIN_TILES,
    VALID_BOARD_SIZES
} from '@common/constants';
import { GameMode, ItemType, TileType } from '@common/enums';
import { Coords, GameSize, Log, ValidityChecker } from '@common/interfaces';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BoardValidationService {
    private _doorCount: number;

    private _gameInfo: GameInfoDto;

    private _sizeConfig: GameSize;

    private _tileSet: Set<BoardTileDto>;

    private _checker: ValidityChecker;

    constructor(private readonly logger: BoardValidationLoggerService, private readonly helper: HelperService) {}

    validateGame(gameInfo: GameInfoDto, isNameTaken: boolean): Log[] {
        if (!this.helper.isBoardEmpty(gameInfo.board)) {
            this.initializeValidityChecker();
            this.setupConfig(gameInfo);

            this._checker.isNameTaken = isNameTaken;
            this.checkFieldsLength();
            this.runThroughBoard();

            this.validateTileAccessibility();
            this.validateItemCount();
            this._checker.terrainTilePercentage = this._checker.terrainTileCount / this._checker.totalTiles;

            return this.logger.log(this._checker, this._sizeConfig);
        }

        return [{ title: "Le jeu n'a pas de plateau", errors: [] }];
    }

    private setupConfig(gameInfo: GameInfoDto): void {
        this._doorCount = 0;
        this._gameInfo = gameInfo;
        this._sizeConfig = GAME_SIZE_CONFIG[gameInfo.size];

        const boardSize = VALID_BOARD_SIZES[gameInfo.size];
        this._checker.totalTiles = boardSize[0] * boardSize[1];
    }

    private initializeValidityChecker(): void {
        this._tileSet = new Set<BoardTileDto>();

        this._checker = {
            isNameTaken: false,
            nameLength: 0,
            descriptionLength: 0,
            invalidDoors: [],
            terrainTileCount: 0,
            totalTiles: 0,
            totalItems: 0,
            terrainTilePercentage: 1,
            areAllTilesAccessible: true,
            isItemOnStructure: false,
            itemCount: this.helper.getInitializedItemRecord(() => 0),
        };

    }

    private checkFieldsLength(): void {
        this._checker.nameLength = this._gameInfo.name.length;
        this._checker.descriptionLength = this._gameInfo.description.length;
    }

    private getBoardTileDto(coords: Coords): BoardTileDto {
        return this._gameInfo.board[coords.y][coords.x];
    }

    private runThroughBoard(): void {
        this._gameInfo.board.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (TERRAIN_TILES.includes(tile.type)) this.handleTerrain(tile);
                else this.handleStructural(tile, { x, y });
            });
        });
    }

    private handleTerrain(tile: BoardTileDto): void {
        this._checker.terrainTileCount++;
        this.processItem(tile);
    }

    private handleStructural(tile: BoardTileDto, coords: Coords): void {
        this.processItem(tile);

        if (tile.item !== ItemType.NONE) {
            this._checker.isItemOnStructure = true;
        }

        if (DOOR_TILES.includes(tile.type) && !this.isValidDoorPlacement(coords)) {
            this._checker.invalidDoors.push(coords);
        }
    }

    private processItem(tile: BoardTileDto): void {
        if (tile.item !== ItemType.NONE) {
            this._checker.itemCount[tile.item]++;
            if (GAMEPLAY_ITEMS.includes(tile.item)) this._checker.totalItems++;
        }
    }

    private isValidDoorPlacement(coords: Coords): boolean {
        this._doorCount++;
        let isValid = this.isValidDoorTileGroup(coords, DIRECTIONS.up, DIRECTIONS.down);
        isValid = isValid && this.isValidDoorTileGroup(coords, DIRECTIONS.right, DIRECTIONS.left);
        return isValid && !this.isValidDoorTileGroup(coords, DIRECTIONS.up, DIRECTIONS.right);
    }

    private isValidDoorTileGroup(coords: Coords, direction1: Coords, direction2: Coords): boolean {
        let isValid = false;

        const newCoords1 = this.getNewCoords(coords, direction1);
        const newCoords2 = this.getNewCoords(coords, direction2);

        if (newCoords1 && newCoords2) {
            const type1 = this._gameInfo.board[newCoords1.y][newCoords1.x].type;
            const type2 = this._gameInfo.board[newCoords2.y][newCoords2.x].type;

            isValid = TERRAIN_TILES.includes(type1) && TERRAIN_TILES.includes(type2);
            isValid = isValid || (TileType.WALL === type1 && TileType.WALL === type2);
        } else {
            isValid = false;
        }

        return isValid;
    }

    private dfs(coords: Coords): void {
        this._tileSet.add(this.getBoardTileDto(coords));

        for (const direction of Object.values(DIRECTIONS)) {
            const newCoords = this.getNewCoords(coords, direction);
            if (newCoords && this.isTileDfs(newCoords)) {
                this.dfs({ x: newCoords.x, y: newCoords.y });
            }
        }
    }

    private isTileDfs(coords: Coords): boolean {
        const tile = this.getBoardTileDto(coords);
        return !this._tileSet.has(tile) && tile.type !== TileType.WALL;
    }

    private getNewCoords(coords: Coords, direction: Coords): Coords | null {
        const newX = coords.x + direction.x;
        const newY = coords.y + direction.y;

        return this.helper.isValidCoord({ x: newX, y: newY }, this._gameInfo.size) ? { x: newX, y: newY } : null;
    }

    private validateTileAccessibility(): void {
        const initCoords = this.findTerrainTile();
        if (initCoords) {
            this.dfs(initCoords);

            this._checker.areAllTilesAccessible = this._checker.terrainTileCount === this._tileSet.size - this._doorCount;
        } else {
            this._checker.areAllTilesAccessible = true;
        }
    }

    private findTerrainTile(): Coords | null {
        let terrainTile: Coords | null = null;

        this._gameInfo.board.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (TERRAIN_TILES.includes(tile.type)) terrainTile = { x, y };
            });
        });

        return terrainTile;
    }

    private validateItemCount(): void {
        for (const item of GAMEPLAY_ITEMS) {
            if (item !== ItemType.RANDOM) {
                this._checker.itemCount[item]--;
            } else {
                this._checker.itemCount[item] -= this._sizeConfig.maxItems;
            }
        }

        this._checker.itemCount[ItemType.START] = this._sizeConfig.maxPlayers - this._checker.itemCount[ItemType.START];

        if (this._gameInfo.gameMode === GameMode.CTF) {
            this._checker.itemCount[ItemType.FLAG]--;
        }
    }

}
