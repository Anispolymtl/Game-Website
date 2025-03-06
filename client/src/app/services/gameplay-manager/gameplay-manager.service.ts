import { inject, Injectable } from '@angular/core';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { ClickType, DOptions, MouseButton } from '@common/constants';
import { Coords, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SocketClientService } from '../socket-client/socket-client.service';

@Injectable({
    providedIn: 'root'
})
export class GameplayManagerService implements TileInteractionService {
    private readonly socketService: SocketClientService;
    private isTurn: boolean;
    private player: Player;

    private playerCoords: Map<Player, Coords>;

    constructor() {
        this.playerCoords = new Map<Player, Coords>();

        this.player = {
            id: 1,
            name: 'Joueur Organisateur',
            avatar: 3,
            score: 2,
            isOrganizer: true,
            isVirtual: false,
            isReady: true,
            isPlaying: true,
            isWinner: false,
            attributes: { health: 4, attack: 6, defense: 5, speed: 4, maxHealth: 8, movement: 5, action: 4, d4: DOptions.ATTACK, d6: DOptions.DEFENSE },
        };

        this.playerCoords.set(this.player, { x: 3, y: 4 });

        this.isTurn = true;

        this.socketService = inject(SocketClientService);

        // TEMP
        this.socketService.emit('set-player', this.player);
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        if (clickEvent.type === ClickType.DOWN) {
            this.handleMouseDown(clickEvent);
        }
    }

    private handleMouseDown(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT && this.isTurn) {
            this.socketService.emit(SocketEvent.movePlayer, clickEvent.coords);
        }
    }
}
