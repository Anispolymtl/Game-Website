import { Injectable } from '@angular/core';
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
}
