import {
    GAMEPLAY_ITEMS,
    ItemType,
    MAX_DESCRIPTION_CHARACTERS,
    MAX_NAME_CHARACTERS,
    MIN_DESCRIPTION_CHARACTERS,
    MIN_NAME_CHARACTERS
} from '@common/constants';
import { GameSize, Log, ValidityChecker } from '@common/interfaces';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BoardValidationLoggerService {
    checker: ValidityChecker;
    sizeConfig: GameSize;
    logs: Log[];

    readonly minTerrainPercentage = 0.5;

    readonly nameTakenTitle = 'Board name is already taken';
    readonly terrainPercentTitle = 'More than half the tiles have to be terrain tiles.';
    readonly itemOnStructureTitle = 'Items can\'t be places on structures';
    readonly nonAccessibleTileTitle = 'All terrain tiles must be accessible.';
    readonly doorPlacementTitle = 'Doors must be placed between opposite walls and opposite terrain. Invalid door at:';
    readonly tooManyTotalItemsTitle = 'There are too many total items on the board.';
    readonly notEnoughTotalItemsTitle = "There aren't enough total items on the board.";
    readonly tooManyItemsTitle = 'There are too many items on the board. You must to remove:';
    readonly notEnoughStartingPos = 'You must place all starting positions.';
    readonly flagTitle = 'There must be exactly one flag in CTF mode only.';
    readonly descriptionTitle = 'The description of the board must be between 10 and 300 characters.';
    readonly nameTitle = 'The name of the board must be between 4 and 30 characters.';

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

    private logFields() {
        this.logName();
        this.logDescription();
    }

    private logTerrainPercentage() {
        if (this.checker.terrainTilePercentage < this.minTerrainPercentage) {
            this.logs.push({ title: this.terrainPercentTitle, errors: [] });
        }
    }

    private logTileAccessibility() {
        if (!this.checker.areAllTilesAccessible) {
            this.logs.push({ title: this.nonAccessibleTileTitle, errors: [] });
        }
    }

    private logDoorPlacement() {
        if (this.checker.invalidDoors.length !== 0) {
            const log: Log = { title: this.doorPlacementTitle, errors: [] };

            for (const coord of this.checker.invalidDoors) {
                log.errors.push(`x: ${coord.x + 1}, y: ${this.sizeConfig.size[1] - coord.y}`);
            }

            this.logs.push(log);
        }
    }

    private logStartingPositions() {
        const startingPosCount = this.checker.itemCount[ItemType.START];
        if (startingPosCount > 0) {
            this.logs.push({
                title: this.notEnoughStartingPos,
                errors: [`You are missing ${startingPosCount} starting positions`],
            });
        }
    }

    private logFlag() {
        if (this.checker.itemCount[ItemType.FLAG] !== 0) {
            this.logs.push({ title: this.flagTitle, errors: [] });
        }
    }

    private logItems() {
        this.logTotalItems();
        this.logIndividualItems();
        this.logItemOnStructure();
    }

    private logTotalItems() {
        const count = this.checker.totalItems - this.sizeConfig.maxItems;

        if (count !== 0) {
            const isExcess = count > 0;
            const action = isExcess ? `You must remove ${count} items` : `You must add ${-count} items`;

            this.logs.push({
                title: isExcess ? this.tooManyTotalItemsTitle : this.notEnoughTotalItemsTitle,
                errors: [action],
            });
        }
    }

    private logIndividualItems() {
        const log: Log = { title: this.tooManyItemsTitle, errors: [] };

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

    private logItemOnStructure() {
        if (this.checker.isItemOnStructure) {
            this.logs.push({ title: this.itemOnStructureTitle, errors: [] });
        }
    }

    private logName() {
        if (this.checker.isNameTaken) {
            this.logs.push({ title: this.nameTakenTitle, errors: [] });
        }

        if (this.checker.nameLength > MAX_NAME_CHARACTERS || this.checker.nameLength < MIN_NAME_CHARACTERS) {
            this.logs.push({ title: this.nameTitle, errors: [] });
        }
    }

    private logDescription() {
        if (this.checker.descriptionLength > MAX_DESCRIPTION_CHARACTERS || this.checker.descriptionLength < MIN_DESCRIPTION_CHARACTERS) {
            this.logs.push({ title: this.descriptionTitle, errors: [] });
        }
    }
}

