import { Injectable } from '@angular/core';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';

@Injectable({
    providedIn: 'root'
})
export class GameplayManagerService implements TileInteractionService {
    // private playerCoords: Map<Player, Coords>;

    handleTileAction(clickEvent: TileClickEvent): void {

    }
}
