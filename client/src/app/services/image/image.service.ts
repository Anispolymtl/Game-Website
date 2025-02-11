import { Injectable } from '@angular/core';
import { ItemType, SERVER_URL, TileType } from '@common/constants';

@Injectable({
    providedIn: 'root',
})
export class ImageService {
    getTileImage(type: TileType): string {
        return `/assets/tiles/${type}.jpg`;
    }

    getItemImage(item: ItemType) {
        return item !== ItemType.NONE ? `/assets/items/${item}.png` : '';
    }

    getGamePreviewImage(id: string | undefined) {
        return `${SERVER_URL}/${id}.png`;
    }
}
