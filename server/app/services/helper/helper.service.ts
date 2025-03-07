import { BoardTile } from '@app-server/model/database/board-tile.schema';
import { BoardSizeKey, ItemType, ValidBoardSizes } from '@common/constants';
import { Coords } from '@common/interfaces';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HelperService {
    isBoardEmpty(board: BoardTile[][]): boolean {
        return board.length === 1 && board[0].length === 0;
    }

    getInitializedItemRecord<T>(initializeFunc: () => T): Record<ItemType, T> {
        const newRecord = {} as Record<ItemType, T>;

        for (const itemType of Object.values(ItemType)) {
            if (typeof itemType === 'number') {
                newRecord[itemType] = initializeFunc();
            }
        }

        return newRecord;
    }

    toString(coords: Coords): string {
        return `${coords.x}-${coords.y}`;
    }

    isValidCoord(coords: Coords, sizeKey: BoardSizeKey): boolean {
        const size = ValidBoardSizes[sizeKey];
        return coords.x >= 0 && coords.x < size[0] && coords.y >= 0 && coords.y < size[0];
    }
}
