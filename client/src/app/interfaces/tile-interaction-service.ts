import { MouseButton } from '@common/constants';
import { TileClickEvent } from './tile-click-event';

export interface TileInteractionService {
    lastPressedButton: MouseButton;

    handleTileAction(clickEvent: TileClickEvent): void;
}
