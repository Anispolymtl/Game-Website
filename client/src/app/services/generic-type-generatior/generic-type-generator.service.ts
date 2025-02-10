import { Injectable } from '@angular/core';
import { BoardSizeKey, GameMode, ItemType } from '@common/constants';
import { GameInfo } from '@common/interfaces';

@Injectable({
    providedIn: 'root'
})
export class GenericTypeGeneratorService {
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
        }
    }

    cloneGameInfo(gameInfo: GameInfo) {
        const newGameInfo = { ...gameInfo };

        newGameInfo.board = gameInfo.board.map(row =>
            row.map(tile => ({ ...tile }))
        );

        return newGameInfo;
    }
}
