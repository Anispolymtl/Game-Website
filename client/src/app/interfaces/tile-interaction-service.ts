import { TileClickEvent } from './tile-click-event';

export interface TileInteractionService {
    handleTileAction(clickEvent: TileClickEvent): void;
}
