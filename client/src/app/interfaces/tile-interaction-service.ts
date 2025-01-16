import { MOUSE_BUTTON } from "src/constants";

export interface TileInteractionService {
    handleTileAction(coords: [x: number, y: number], button: MOUSE_BUTTON): void;
}