import { Component } from '@angular/core';
import { ItemType } from '@common/constants';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';

@Component({
    selector: 'app-player-inventory',
    imports: [InventoryTileComponent],
    templateUrl: './player-inventory.component.html',
    styleUrl: './player-inventory.component.scss',
})
export class PlayerInventoryComponent {
    item1: ItemType = ItemType.NONE;
    item2: ItemType = ItemType.NONE;
}
