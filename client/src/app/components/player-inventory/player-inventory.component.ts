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
    itemType1: ItemType = ItemType.COND1;
    itemType2: ItemType = ItemType.NONE;
}
