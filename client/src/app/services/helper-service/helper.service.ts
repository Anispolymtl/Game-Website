import { inject, Injectable } from '@angular/core';
import { TERRAIN_TILES } from '@common/constants';
import { BoardTile, Coords } from '@common/interfaces';
import { BoardService } from '../board-service/board.service';

@Injectable({
    providedIn: 'root'
})
export class HelperService {
    private readonly boardService: BoardService = inject(BoardService);

    isBoardEmpty(board: BoardTile[][]) {
        return board.length === 1 && board[0].length === 0;
    }

    isItemMoveValid(coords: Coords): boolean {
        return TERRAIN_TILES.includes(this.boardService.getTileType(coords));
    }
}
