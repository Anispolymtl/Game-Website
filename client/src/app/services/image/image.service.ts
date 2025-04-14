import { Injectable } from '@angular/core';
import { SERVER_URL } from '@common/constants';
import { ItemType, TileType } from '@common/enums';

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
