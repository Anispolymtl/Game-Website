import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { ITEM_TILE_HEIGHT, ITEM_TILE_WIDTH, ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE, ItemType } from '@common/constants';

@Component({
    selector: 'app-inventory-tile',
    imports: [CommonModule],
    templateUrl: './inventory-tile.component.html',
    styleUrl: './inventory-tile.component.scss',
})
export class InventoryTileComponent implements OnInit {
    @Input() type: ItemType;

    itemType = ItemType;
    hoveredItemType: ItemType | null;
    itemDescription: string;
    itemTitle: string;
    itemImage: string;

    tileHeight = ITEM_TILE_HEIGHT;
    tileWidth = ITEM_TILE_WIDTH;

    ngOnInit() {
        this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.type];
        this.itemTitle = ITEM_TYPE_TITLE[this.type];
    }

    onHover(item: ItemType): void {
        this.hoveredItemType = item;
        this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.type];
        this.itemTitle = ITEM_TYPE_TITLE[this.type];
    }

    onMouseLeave(): void {
        this.hoveredItemType = null;
    }

    onNewItem(): void {
        this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.type];
        this.itemTitle = ITEM_TYPE_TITLE[this.type];
    }
}
