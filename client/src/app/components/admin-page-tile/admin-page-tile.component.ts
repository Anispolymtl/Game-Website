import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameInfo } from '@common/interfaces';

@Component({
    selector: 'app-admin-page-tile',
    imports: [RouterLink],
    templateUrl: './admin-page-tile.component.html',
    styleUrl: './admin-page-tile.component.scss',
})
export class AdminPageTileComponent {

    hoveredGameId: number | null = null;

    onHover(gameId: number) {
        this.hoveredGameId = gameId;
    }

    onLeave() {
        this.hoveredGameId = null;
    }
    
    @Input() mock : Array<GameInfo>;
}
