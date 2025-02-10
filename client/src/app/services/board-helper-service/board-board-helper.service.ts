import { inject, Injectable } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';
import { TERRAIN_TILES } from '@common/constants';
import { BoardTile, Coords } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class BoardHelperService {
    private readonly boardService: BoardService = inject(BoardService);

    isBoardEmpty(board: BoardTile[][]) {
        return board.length === 1 && board[0].length === 0;
    }

    isItemMoveValid(coords: Coords): boolean {
        return TERRAIN_TILES.includes(this.boardService.getTileType(coords));
    }
}
