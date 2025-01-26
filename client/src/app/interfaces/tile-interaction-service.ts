import { MouseButton } from '@common/constants';

export interface TileInteractionService {
    handleTileAction(coords: [x: number, y: number], button: MouseButton): void;
}
