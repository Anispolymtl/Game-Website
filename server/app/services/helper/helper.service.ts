import { BoardTile } from '@app-server/model/database/board-tile.schema';
import { ItemType } from '@common/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HelperService {
    isBoardEmpty(board: BoardTile[][]) {
        return board.length === 1 && board[0].length === 0;
    }

    getInitializedItemRecord<T>(initializeFunc: () => T) {
        const newRecord = {} as Record<ItemType, T>;

        for (const itemType of Object.values(ItemType)) {
            if (typeof itemType === 'number') {
                newRecord[itemType] = initializeFunc();
            }
        }

        return newRecord;
    }
}
