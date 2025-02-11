import { Injectable } from '@angular/core';
import { BoardSizeKey, GameMode, ItemType } from '@common/constants';
import { GameInfo } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class GenericObjectGeneratorService {
    getInitializedItemRecord<T>(initializeFunc: () => T) {
        const newRecord = {} as Record<ItemType, T>;

        for (const itemType of Object.values(ItemType)) {
            if (typeof itemType === 'number') {
                newRecord[itemType] = initializeFunc();
            }
        }

        return newRecord;
    }

    getGenericGameinfo(sizeKey: BoardSizeKey, gameMode: GameMode): GameInfo {
        return {
            name: '',
            gameMode,
            imageLink: '',
            description: '',
            modifDate: new Date(),
            visibility: false,
            size: sizeKey,
            board: [[]],
        };
    }

    cloneGameInfo(gameInfo: GameInfo) {
        const newDate = new Date(gameInfo.modifDate);
        const newGameInfo = JSON.parse(JSON.stringify(gameInfo));
        newGameInfo.modifDate = newDate;
        return newGameInfo;
    }
}
