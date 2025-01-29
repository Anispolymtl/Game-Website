import { Injectable } from '@angular/core';
import { ItemType, TileType } from '@common/constants';

@Injectable({
    providedIn: 'root',
})
export class ImageService {
    getTileImage(type: TileType): string {
        return `/assets/tiles/${type}.png`;
    }

    getItemImage(item: ItemType) {
        return `/assets/items/${item}.png`;
    }
}
