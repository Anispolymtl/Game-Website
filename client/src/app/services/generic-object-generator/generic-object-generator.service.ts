import { Injectable } from '@angular/core';
import { BoardSizeKey } from '@common/constants';
import { GameMode, ItemType } from '@common/enums';
import { GameInfo } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class GenericObjectGeneratorService {
    getInitializedItemRecord<T>(initializeFunc: () => T): Record<ItemType, T> {
        const newRecord = {} as Record<ItemType, T>;

        for (const itemType of Object.values(ItemType)) {
            if (typeof itemType === 'number') {
                newRecord[itemType] = initializeFunc();
            }
        }

        return newRecord;
    }

    getGenericGameInfo(sizeKey: BoardSizeKey, gameMode: GameMode): GameInfo {
        return {
            name: '',
            gameMode,
            description: '',
            modifDate: new Date(),
            visibility: false,
            size: sizeKey,
            board: [[]],
        };
    }

    cloneGameInfo(gameInfo: GameInfo): GameInfo {
        const newDate = new Date(gameInfo.modifDate);
        const newGameInfo: GameInfo = JSON.parse(JSON.stringify(gameInfo));
        newGameInfo.modifDate = newDate;
        return newGameInfo;
    }
}
