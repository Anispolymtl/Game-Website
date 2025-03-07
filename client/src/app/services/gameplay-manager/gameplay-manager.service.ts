import { inject, Injectable } from '@angular/core';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { ClickType, DOptions, MouseButton } from '@common/constants';
import { Coords, Player, PlayerMoves } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { concatMap, delay, from, of } from 'rxjs';
import { BoardService } from '../board/board.service';
import { SocketClientService } from '../socket-client/socket-client.service';

@Injectable({
    providedIn: 'root'
})
export class GameplayManagerService implements TileInteractionService {
    private readonly socketService: SocketClientService;
    private readonly boardService: BoardService;
    private isTurn: boolean;
    private player: Player;

    private playerCoords: Record<string, Coords>;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.boardService = inject(BoardService);
        this.playerCoords = {} as Record<string, Coords>;

        this.player = {
            id: '1',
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

        this.playerCoords[this.player.id] = { x: 4, y: 4 };

        this.isTurn = true;

        // TEMP
        this.socketService.emit('set-player', this.player);
        this.configureSockets();
    }

    configureSockets() {
        this.socketService.on(SocketEvent.movePlayer, (playerMoves: PlayerMoves) => this.moveSequence(playerMoves));
    }

    handleTileAction(clickEvent: TileClickEvent): void {
        if (clickEvent.type === ClickType.DOWN) {
            this.handleMouseDown(clickEvent);
        }
    }

    // private obtainValidMoves() {
    //     this.socketService.emit(SocketEvent.obtainValidMoves, undefined, (validCoords: Coords[]) => {

    //     });
    // }

    private handleMouseDown(clickEvent: TileClickEvent): void {
        if (clickEvent.button === MouseButton.LEFT && this.isTurn) {
            this.socketService.emit(SocketEvent.movePlayer, clickEvent.coords);
        }
    }

    private moveSequence(playerMoves: PlayerMoves) {
        from(playerMoves.moves).pipe(
            concatMap(move => of(move).pipe(
                delay(150),
            ))
        ).subscribe((move: Coords) => {
            this.boardService.moveAvatar(this.playerCoords[playerMoves.id], move);
            this.playerCoords[playerMoves.id] = move;
        })
    }
}
