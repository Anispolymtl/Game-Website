import { BoardTile } from '@common/interfaces';

export interface VisualBoardTile {
    isPopup: boolean,
    boardTile: BoardTile,
    avatar?: number,
    isHighlighted: boolean,
    isPath: boolean,
    isAction: boolean,
}
