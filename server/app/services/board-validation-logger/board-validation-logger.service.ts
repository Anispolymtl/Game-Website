import {
    descriptionTitle,
    doorPlacementTitle,
    flagTitle,
    itemOnStructureTitle,
    minTerrainPercentage,
    nameTakenTitle,
    nameTitle,
    nonAccessibleTileTitle,
    notEnoughStartingPos,
    notEnoughTotalItemsTitle,
    terrainPercentTitle,
    tooManyItemsTitle,
    tooManyTotalItemsTitle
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

    private logFields() {
        this.logName();
        this.logDescription();
    }

    private logTerrainPercentage() {
        if (this.checker.terrainTilePercentage < minTerrainPercentage) {
            this.logs.push({ title: terrainPercentTitle, errors: [] });
        }
    }

    private logTileAccessibility() {
        if (!this.checker.areAllTilesAccessible) {
            this.logs.push({ title: nonAccessibleTileTitle, errors: [] });
        }
    }

    private logDoorPlacement() {
        if (this.checker.invalidDoors.length !== 0) {
            const log: Log = { title: doorPlacementTitle, errors: [] };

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
                title: notEnoughStartingPos,
                errors: [`Il vous manque ${startingPosCount} positions de départ.`],
            });
        }
    }

    private logFlag() {
        if (this.checker.itemCount[ItemType.FLAG] !== 0) {
            this.logs.push({ title: flagTitle, errors: [] });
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
            const action = isExcess ? `Vous devez retirer ${count} items` : `Vous devez ajouter ${-count} items`;

            this.logs.push({
                title: isExcess ? tooManyTotalItemsTitle : notEnoughTotalItemsTitle,
                errors: [action],
            });
        }
    }

    private logIndividualItems() {
        const log: Log = { title: tooManyItemsTitle, errors: [] };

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
            this.logs.push({ title: itemOnStructureTitle, errors: [] });
        }
    }

    private logName() {
        if (this.checker.isNameTaken) {
            this.logs.push({ title: nameTakenTitle, errors: [] });
        }

        if (this.checker.nameLength > MAX_NAME_CHARACTERS || this.checker.nameLength < MIN_NAME_CHARACTERS) {
            this.logs.push({ title: nameTitle, errors: [] });
        }
    }

    private logDescription() {
        if (this.checker.descriptionLength > MAX_DESCRIPTION_CHARACTERS || this.checker.descriptionLength < MIN_DESCRIPTION_CHARACTERS) {
            this.logs.push({ title: descriptionTitle, errors: [] });
        }
    }
}


