import { Injectable } from '@angular/core';
import { ItemType, SERVER_URL, TileType } from '@common/constants';

@Injectable({
    providedIn: 'root',
})
export class ImageService {
    getTileImage(type: TileType): string {
        return `./assets/tiles/${type}.png`;
    }

    getItemImage(item: ItemType): string {
        return item !== ItemType.NONE ? `./assets/items/${item}.png` : '';
    }

    getAvatarImage(avatar: number | undefined): string {
        return avatar !== undefined ? `./assets/avatars/${avatar}.png` : '';
    }

    getGamePreviewImage(id: string | undefined): string {
        const timestamp = new Date().getTime();
        return `${SERVER_URL}/${id}.webp?t=${timestamp}`;
    }
}
