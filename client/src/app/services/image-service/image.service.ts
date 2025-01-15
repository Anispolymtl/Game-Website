import { Injectable } from '@angular/core';
import { TILE_TYPE } from 'src/constants';

@Injectable({
    providedIn: 'root'
})
export class ImageService {

    constructor() {}

    getTileImage(type: TILE_TYPE): string {
        return `../../../assets/tiles/${type}.png`;
    }
}
