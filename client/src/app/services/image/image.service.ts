import { Injectable } from '@angular/core';
import { ItemType, SERVER_URL, TileType } from '@common/constants';

@Injectable({
    providedIn: 'root',
})
export class ImageService {
    getTileImage(type: TileType): string {
        return `./assets/tiles/${type}.webp`;
    }

    getItemImage(item: ItemType): string {
        return item !== ItemType.NONE ? `./assets/items/${item}.webp` : '';
    }

    getGamePreviewImage(id: string | undefined): string {
        const timestamp = new Date().getTime();
        return `${SERVER_URL}/${id}.webp?t=${timestamp}`;
    }
}
