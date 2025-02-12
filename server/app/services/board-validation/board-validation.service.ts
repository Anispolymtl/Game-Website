import { BoardTileDto } from '@app-server/model/dto/board-tile.dto';
import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { BoardValidationLoggerService } from '@app-server/services/board-validation-logger/board-validation-logger.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import {
    DOOR_TILES,
    GameMode,
    GAMEPLAY_ITEMS,
    GameSizeConfig,
    ItemType,
    TERRAIN_TILES,
    TileType,
    ValidBoardSizes
} from '@common/constants';
import { Coords, GameSize, Log, ValidityChecker } from '@common/interfaces';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BoardValidationService {
    readonly directions = {
        down: { x: 0, y: -1 },
        right: { x: 1, y: 0 },
        up: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
    };

    private doorCount: number;

    private gameInfo: GameInfoDto;

    private sizeConfig: GameSize;

    private tileSet: Set<BoardTileDto>;

    private checker: ValidityChecker;

    constructor(private readonly logger: BoardValidationLoggerService, private readonly helper: HelperService) {}

    validateGame(gameInfo: GameInfoDto, isNameTaken: boolean): Log[] {
        if (!this.helper.isBoardEmpty(gameInfo.board)) {
            this.initializeValidityChecker();
            this.setupConfig(gameInfo);

            this.checker.isNameTaken = isNameTaken;
            this.checkFieldsLength();
            this.runThroughBoard();

            this.validateTileAccessibility();
            this.validateItemCount();
            this.checker.terrainTilePercentage = this.checker.terrainTileCount / this.checker.totalTiles;

            return this.logger.log(this.checker, this.sizeConfig);
        }

        return [{ title: "Le jeu n'a pas de plateau", errors: [] }];
    }

    private setupConfig(gameInfo: GameInfoDto) {
        this.doorCount = 0;
        this.gameInfo = gameInfo;
        this.sizeConfig = GameSizeConfig[gameInfo.size];

        const boardSize = ValidBoardSizes[gameInfo.size];
        this.checker.totalTiles = boardSize[0] * boardSize[1];
    }

    private initializeValidityChecker() {
        this.tileSet = new Set<BoardTileDto>();

        this.checker = {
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

    private checkFieldsLength() {
        this.checker.nameLength = this.gameInfo.name.length;
        this.checker.descriptionLength = this.gameInfo.description.length;
    }

    private getBoardTileDto(coords: Coords) {
        return this.gameInfo.board[coords.y][coords.x];
    }

    private runThroughBoard() {
        this.gameInfo.board.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (TERRAIN_TILES.includes(tile.type)) this.handleTerrain(tile);
                else this.handleStructural(tile, { x, y });
            });
        });
    }

    private handleTerrain(tile: BoardTileDto) {
        this.checker.terrainTileCount++;
        this.processItem(tile);
    }

    private handleStructural(tile: BoardTileDto, coords: Coords) {
        this.processItem(tile);

        if (tile.item !== ItemType.NONE) {
            this.checker.isItemOnStructure = true;
        }

        if (DOOR_TILES.includes(tile.type) && !this.isValidDoorPlacement(coords)) {
            this.checker.invalidDoors.push(coords);
        }
    }

    private processItem(tile: BoardTileDto) {
        if (tile.item !== ItemType.NONE) {
            this.checker.itemCount[tile.item]++;
            if (GAMEPLAY_ITEMS.includes(tile.item)) this.checker.totalItems++;
        }
    }

    private isValidDoorPlacement(coords: Coords) {
        this.doorCount++;
        let isValid = this.isValidDoorTileGroup(coords, this.directions.up, this.directions.down);
        isValid = isValid && this.isValidDoorTileGroup(coords, this.directions.right, this.directions.left);
        return isValid && !this.isValidDoorTileGroup(coords, this.directions.up, this.directions.right);
    }

    private isValidDoorTileGroup(coords: Coords, direction1: Coords, direction2: Coords) {
        let isValid = false;

        const newCoords1 = this.getNewCoords(coords, direction1);
        const newCoords2 = this.getNewCoords(coords, direction2);

        if (newCoords1 && newCoords2) {
            const type1 = this.gameInfo.board[newCoords1.y][newCoords1.x].type;
            const type2 = this.gameInfo.board[newCoords2.y][newCoords2.x].type;

            isValid = TERRAIN_TILES.includes(type1) && TERRAIN_TILES.includes(type2);
            isValid = isValid || (TileType.WALL === type1 && TileType.WALL === type2);
        } else {
            isValid = false;
        }

        return isValid;
    }

    private dfs(coords: Coords) {
        this.tileSet.add(this.getBoardTileDto(coords));

        for (const direction of Object.values(this.directions)) {
            const newCoords = this.getNewCoords(coords, direction);
            if (newCoords && this.isTileDfs(newCoords)) {
                this.dfs({ x: newCoords.x, y: newCoords.y });
            }
        }
    }

    private isTileDfs(coords: Coords): boolean {
        const tile = this.getBoardTileDto(coords);
        return !this.tileSet.has(tile) && tile.type !== TileType.WALL;
    }

    private getNewCoords(coords: Coords, direction: Coords): Coords | null {
        const newX = coords.x + direction.x;
        const newY = coords.y + direction.y;

        return this.isValidCoord({ x: newX, y: newY }) ? { x: newX, y: newY } : null;
    }

    private isValidCoord(coords: Coords) {
        const size = ValidBoardSizes[this.gameInfo.size];
        return coords.x >= 0 && coords.x < size[0] && coords.y >= 0 && coords.y < size[0];
    }

    private validateTileAccessibility() {
        const initCoords = this.findTerrainTile();
        if (initCoords) {
            this.dfs(initCoords);

            this.checker.areAllTilesAccessible = this.checker.terrainTileCount === this.tileSet.size - this.doorCount;
        } else {
            this.checker.areAllTilesAccessible = true;
        }
    }

    private findTerrainTile(): Coords | null {
        let terrainTile: Coords | null = null;

        this.gameInfo.board.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (TERRAIN_TILES.includes(tile.type)) terrainTile = { x, y };
            });
        });

        return terrainTile;
    }

    private validateItemCount() {
        for (const item of GAMEPLAY_ITEMS) {
            if (item !== ItemType.RAND) {
                this.checker.itemCount[item]--;
            } else {
                this.checker.itemCount[item] -= this.sizeConfig.maxItems;
            }
        }

        this.checker.itemCount[ItemType.START] = this.sizeConfig.maxPlayers - this.checker.itemCount[ItemType.START];

        if (this.gameInfo.gameMode === GameMode.CTF) {
            this.checker.itemCount[ItemType.FLAG]--;
        }
    }

}
