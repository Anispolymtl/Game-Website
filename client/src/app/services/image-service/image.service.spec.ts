import { TestBed } from '@angular/core/testing';

import { ImageService } from './image.service';
import { ItemType, TileType } from '@common/constants';

describe('ImageService', () => {
    let service: ImageService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(ImageService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
    describe('getTileImage', () => {
        it('should return the correct image path for a given tile type', () => {
            const tileTpe = TileType.WATER;
            const expectedPath = `/assets/tiles/${tileTpe}.png`;
            expect(service.getTileImage(tileTpe)).toBe(expectedPath);
        });
    });
    describe('getItemImage', () => {
        it('should return the correct image path for a given item type', () => {
            const tileItem = ItemType.ATTR1;
            const expectedPath = `/assets/items/${tileItem}.png`;
            expect(service.getItemImage(tileItem)).toBe(expectedPath);
        });
        it('should return an empty string if the given item type is NONE', () => {
            const tileItem = ItemType.NONE;
            const expectedPath = '';
            expect(service.getItemImage(tileItem)).toBe(expectedPath);
        });
    });
});
