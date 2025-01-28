import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-item-tile',
    imports: [],
    templateUrl: './item-tile.component.html',
    styleUrl: './item-tile.component.scss',
})
export class ItemTileComponent {
    @Input() type: string;
}
