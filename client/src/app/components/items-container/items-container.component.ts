import { Component } from '@angular/core';
import { ItemType } from '@common/constants';
import { ItemTileComponent } from '../item-tile/item-tile.component';

@Component({
    selector: 'app-items-container',
    imports: [ItemTileComponent],
    templateUrl: './items-container.component.html',
    styleUrl: './items-container.component.scss'
})
export class ItemsContainerComponent {
    itemType = ItemType;


}
