import {
    DESCRIPTION_TITLE,
    DOOR_PLACEMENT_TITLE,
    FLAG_TITLE,
    ITEM_ON_STRUCTURE_TITLE,
    MIN_TERRAIN_PERCENTAGE,
    NAME_TAKEN_TITLE,
    NAME_TITLE,
    NON_ACCESSIBLE_TILE_TITLE,
    NOT_ENOUGH_STARTING_POS,
    NOT_ENOUGH_TOTAL_ITEMS_TITLE,
    TERRAIN_PERCENT_TITLE,
    TOO_MANY_ITEMS_TITLE,
    TOO_MANY_TOTAL_ITEMS_TITLE
} from '@app-server/constants/titles';
import {
    GAMEPLAY_ITEMS,
    MAX_DESCRIPTION_CHARACTERS,
    MAX_NAME_CHARACTERS,
    MIN_DESCRIPTION_CHARACTERS,
    MIN_NAME_CHARACTERS,
} from '@common/constants';
import { ItemType } from '@common/enums';
import { GameSize, Log, ValidityChecker } from '@common/interfaces';
import { Injectable } from '@nestjs/common';


@Injectable()
export class BoardValidationLoggerService {
    checker: ValidityChecker;
    sizeConfig: GameSize;
    logs: Log[];

    log(checker: ValidityChecker, sizeConfig: GameSize): Log[] {
        this.logs = [];
        this.checker = checker;
        this.sizeConfig = sizeConfig;

        this.logFields();
        this.logTerrainPercentage();
        this.logTileAccessibility();
        this.logDoorPlacement();
        this.logStartingPositions();
        this.logFlag();
        this.logItems();

        return this.logs;
    }

    private logFields(): void {
        this.logName();
        this.logDescription();
    }

    private logTerrainPercentage(): void {
        if (this.checker.terrainTilePercentage < MIN_TERRAIN_PERCENTAGE) {
            this.logs.push({ title: TERRAIN_PERCENT_TITLE, errors: [] });
        }
    }

    private logTileAccessibility(): void {
        if (!this.checker.areAllTilesAccessible) {
            this.logs.push({ title: NON_ACCESSIBLE_TILE_TITLE, errors: [] });
        }
    }

    private logDoorPlacement(): void {
        if (this.checker.invalidDoors.length !== 0) {
            const log: Log = { title: DOOR_PLACEMENT_TITLE, errors: [] };

            for (const coord of this.checker.invalidDoors) {
                log.errors.push(`x: ${coord.x + 1}, y: ${this.sizeConfig.size[1] - coord.y}`);
            }

            this.logs.push(log);
        }
    }

    private logStartingPositions(): void {
        const startingPosCount = this.checker.itemCount[ItemType.START];
        if (startingPosCount > 0) {
            this.logs.push({
                title: NOT_ENOUGH_STARTING_POS,
                errors: [`Il vous manque ${startingPosCount} positions de départ.`],
            });
        }
    }

    private logFlag(): void {
        if (this.checker.itemCount[ItemType.FLAG] !== 0) {
            this.logs.push({ title: FLAG_TITLE, errors: [] });
        }
    }

    private logItems(): void {
        this.logTotalItems();
        this.logIndividualItems();
        this.logItemOnStructure();
    }

    private logTotalItems(): void {
        const count = this.checker.totalItems - this.sizeConfig.maxItems;

        if (count !== 0) {
            const isExcess = count > 0;
            const action = isExcess ? `Vous devez retirer ${count} items` : `Vous devez ajouter ${-count} items`;

            this.logs.push({
                title: isExcess ? TOO_MANY_TOTAL_ITEMS_TITLE : NOT_ENOUGH_TOTAL_ITEMS_TITLE,
                errors: [action],
            });
        }
    }

    private logIndividualItems(): void {
        const log: Log = { title: TOO_MANY_ITEMS_TITLE, errors: [] };

        for (const item of GAMEPLAY_ITEMS) {
            const count = this.checker.itemCount[item];
            if (count > 0) {
                log.errors.push(`${count} ${ItemType[item]}`);
            }
        }

        if (log.errors.length > 0) {
            this.logs.push(log);
        }
    }

    private logItemOnStructure(): void {
        if (this.checker.isItemOnStructure) {
            this.logs.push({ title: ITEM_ON_STRUCTURE_TITLE, errors: [] });
        }
    }

    private logName(): void {
        if (this.checker.isNameTaken) {
            this.logs.push({ title: NAME_TAKEN_TITLE, errors: [] });
        }

        if (this.checker.nameLength > MAX_NAME_CHARACTERS || this.checker.nameLength < MIN_NAME_CHARACTERS) {
            this.logs.push({ title: NAME_TITLE, errors: [] });
        }
    }

    private logDescription(): void {
        if (this.checker.descriptionLength > MAX_DESCRIPTION_CHARACTERS || this.checker.descriptionLength < MIN_DESCRIPTION_CHARACTERS) {
            this.logs.push({ title: DESCRIPTION_TITLE, errors: [] });
        }
    }
}


