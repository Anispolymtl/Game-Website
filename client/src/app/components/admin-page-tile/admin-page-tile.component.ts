import { Component } from '@angular/core';

@Component({
    selector: 'app-admin-page-tile',
    imports: [],
    templateUrl: './admin-page-tile.component.html',
    styleUrl: './admin-page-tile.component.scss',
})
export class AdminPageTileComponent {
    showDescription: boolean = false;
    descriptionText: string = 'Hover over image to display this text';

    onHover() {
        this.showDescription = true;
    }

    onLeave() {
        this.showDescription = false;
    }
}
