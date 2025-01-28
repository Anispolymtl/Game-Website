import { TileType, ItemType } from '@common/constants';

export class Tile {
    type: TileType;
    item: ItemType;

    constructor(type = TileType.BASE, item = ItemType.NONE) {
        this.type = type;
        this.item = item;
    }
}
