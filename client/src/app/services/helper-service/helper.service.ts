import { Injectable } from '@angular/core';
import { BoardSizeKey, GameMode, GAMEPLAY_ITEMS, ItemType, TERRAIN_TILES } from '@common/constants';
import { BoardTile, Coords, GameInfo } from '@common/interfaces';
import { BoardService } from '../board-service/board.service';

@Injectable({
    providedIn: 'root'
})
export class HelperService {
    private readonly boardService: BoardService;

    isBoardEmpty(board: BoardTile[][]) {
        return board.length === 1 && board[0].length === 0;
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

    getInitializedItemRecord<T>(initializeFunc: () => T) {
        const newRecord = {} as Record<ItemType, T>;

        for (const itemType of Object.values(ItemType)) {
            if (typeof itemType === 'number') {
                newRecord[itemType] = initializeFunc();
            }
        }

        return newRecord;
    }

    isItemMoveValid(coords: Coords): boolean {
        return TERRAIN_TILES.includes(this.boardService.getTileType(coords));
    }

    isGameplayItem(item: ItemType) {
        return GAMEPLAY_ITEMS.includes(item);
    }
}
