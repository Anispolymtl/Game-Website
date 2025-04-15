import { Component, EventEmitter, Input, Output } from '@angular/core';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { EMPTY_COORDS } from '@common/constants';
import { ItemType } from '@common/enums';
import { Coords } from '@common/interfaces';

@Component({
    selector: 'app-inventory-full-popup',
    imports: [InventoryTileComponent],
    templateUrl: './inventory-full-popup.component.html',
    styleUrl: './inventory-full-popup.component.scss',
})
export class InventoryFullPopupComponent {
    @Input() inventorySlot1: ItemType = ItemType.NONE;
    @Input() inventorySlot2: ItemType = ItemType.NONE;
    @Input() itemPickedUp: ItemType = ItemType.NONE;
    @Input() itemCoords: Coords = EMPTY_COORDS;
    @Output() itemRejected = new EventEmitter<ItemType>();

    rejectedItem: ItemType;

    constructor() {
        this.rejectedItem = ItemType.NONE;
    }

    selectItem(item: ItemType): void {
        this.rejectedItem = item;
    }

    rejectItem(): void {
        if (this.rejectedItem) {
            this.itemRejected.emit(this.rejectedItem);
        }
    }
}
