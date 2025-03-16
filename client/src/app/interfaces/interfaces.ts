import { BoardTile } from '@common/interfaces';

export interface VisualBoardTile {
    boardTile: BoardTile;
    avatar?: number;
    isHighlighted: boolean;
    isPath: boolean;
    isAction: boolean;
}
