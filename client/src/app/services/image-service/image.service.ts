import { Injectable } from '@angular/core';
import { TileType } from '@common/constants';

@Injectable({
    providedIn: 'root',
})
export class ImageService {
    getTileImage(type: TileType): string {
        return `../../../assets/tiles/${type}.png`;
    }
}
