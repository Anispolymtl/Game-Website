import { BoardTileComponent } from "@app/components/board-tile/board-tile.component";

export interface TileInteractionService {
    handleTileAction(tile: BoardTileComponent): void;
}