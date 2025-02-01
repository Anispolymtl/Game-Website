import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GameInfo } from '@common/interfaces';
import { ValidBoardSizes } from '@common/constants';
// import { Dimensions } from '@common/constants';

@Component({
    selector: 'app-admin-page-tile',
    standalone: true,
    imports: [RouterLink, FormsModule],
    templateUrl: './admin-page-tile.component.html',
    styleUrl: './admin-page-tile.component.scss',
})
export class AdminPageTileComponent {
    @Input() game: GameInfo;
    @Output() visibilityChanged = new EventEmitter<{ id: number; visibility: boolean }>();
    @Output() deletedGame = new EventEmitter<{ id: number }>();

    validBoardSizes = ValidBoardSizes;
    hoveredGameId: number | null = null;

    onVisibilityChange(game: GameInfo) {
        this.visibilityChanged.emit({
            id: game.id,
            visibility: !game.visibility,
        });
        // console.log('Child component: Visibility changed', game); // Debug log
    }

    onDeletedGame(game: GameInfo) {
        this.deletedGame.emit({
            id: game.id,
        });
    }

    onHover(gameId: number) {
        this.hoveredGameId = gameId;
    }

    onLeave() {
        this.hoveredGameId = null;
    }

    getSizeAsString() {
        const size = ValidBoardSizes[this.game.size];
        return `${size[0]} x ${size[1]}`;
    }
}
