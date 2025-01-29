import { Component } from '@angular/core';
import { ItemTileComponent } from '@app/components/item-tile/item-tile.component';
import { ItemType } from '@common/constants';

@Component({
    selector: 'app-items-container',
    imports: [ItemTileComponent],
    templateUrl: './items-container.component.html',
    styleUrl: './items-container.component.scss',
})
export class ItemsContainerComponent {
    itemType = ItemType;
}
