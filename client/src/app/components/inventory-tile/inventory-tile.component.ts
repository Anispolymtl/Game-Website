import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE } from '@common/constants';
import { ItemType } from '@common/enums';

@Component({
    selector: 'app-inventory-tile',
    imports: [CommonModule],
    templateUrl: './inventory-tile.component.html',
    styleUrl: './inventory-tile.component.scss',
})
export class InventoryTileComponent implements OnInit, OnChanges {
    @Input() type: ItemType = ItemType.NONE;

    itemType = ItemType;
    hoveredItemType: ItemType | null;
    itemDescription: string;
    itemTitle: string;

    constructor() {
        this.hoveredItemType = null;
        this.itemDescription = '';
        this.itemTitle = '';
    }

    ngOnInit(): void {
        this.onNewItem();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['type']) {
            this.onNewItem();
        }
    }

    onHover(item: ItemType): void {
        this.hoveredItemType = item;
        this.onNewItem();
    }

    onMouseLeave(): void {
        this.hoveredItemType = null;
    }

    private onNewItem(): void {
        this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.type];
        this.itemTitle = ITEM_TYPE_TITLE[this.type];
    }
}
