import { Injectable } from '@angular/core';
import { ItemType, SERVER_URL, TileType } from '@common/constants';

@Injectable({
    providedIn: 'root',
})
export class ImageService {
    getTileImage(type: TileType): string {
        return `/assets/tiles/${type}.png`;
    }

    getItemImage(item: ItemType) {
        return item !== ItemType.NONE ? `/assets/items/${item}.png` : '';
    }

    getGamePreviewImage(id: string | undefined) {
        let imagePath: string;
        if (id) imagePath = `${SERVER_URL}/${id}.png`;
        else imagePath = './assets/logo.png';

        return imagePath;
    }
}
