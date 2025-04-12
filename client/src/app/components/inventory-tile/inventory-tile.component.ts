import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { ITEM_TILE_HEIGHT, ITEM_TILE_WIDTH, ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE } from '@common/constants';
import { ItemType } from "@common/enums";

@Component({
    selector: 'app-inventory-tile',
    imports: [CommonModule],
    templateUrl: './inventory-tile.component.html',
    styleUrl: './inventory-tile.component.scss',
})
export class InventoryTileComponent implements OnInit, OnChanges {
    @Input() type: ItemType;

    itemType = ItemType;
    hoveredItemType: ItemType | null;
    itemDescription: string;
    itemTitle: string;
    itemImage: string;

    tileHeight: string;
    tileWidth: string;

    constructor() {
        this.hoveredItemType = null;
        this.itemDescription = '';
        this.itemTitle = '';
        this.itemImage = '';
        this.tileHeight = ITEM_TILE_HEIGHT;
        this.tileWidth = ITEM_TILE_WIDTH;
    }

    ngOnInit() {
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

    onNewItem(): void {
        this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.type];
        this.itemTitle = ITEM_TYPE_TITLE[this.type];
    }
}
