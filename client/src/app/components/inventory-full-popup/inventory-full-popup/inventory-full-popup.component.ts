import { Component, EventEmitter, Input, Output } from '@angular/core';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { ItemType } from '@common/constants';

@Component({
    selector: 'app-inventory-full-popup',
    imports: [InventoryTileComponent],
    templateUrl: './inventory-full-popup.component.html',
    styleUrl: './inventory-full-popup.component.scss',
})
export class InventoryFullPopupComponent {
    @Input() inventorySlot1: ItemType;
    @Input() inventorySlot2: ItemType;
    @Input() itemPickedUp: ItemType;
    @Input() itemCoords: { x: number; y: number };
    @Output() itemRejected = new EventEmitter<ItemType>();

    rejectedItem: ItemType;

    selectItem(item: ItemType): void {
        this.rejectedItem = item;
    }

    rejectItem(): void {
        if (this.rejectedItem) {
            this.itemRejected.emit(this.rejectedItem);
        }
    }
}
