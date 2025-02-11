import { TestBed } from '@angular/core/testing';

import { ItemType, SERVER_URL, TileType } from '@common/constants';
import { ImageService } from './image.service';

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
            const expectedPath = `/assets/tiles/${tileTpe}.jpg`;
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
    describe('getGamePreviewImage', () => {
        it('should return the correct preview image path when an ID is provided', () => {
            const id = '12345';
            const expectedPath = `${SERVER_URL}/${id}.png`;
            expect(service.getGamePreviewImage(id)).toBe(expectedPath);
        });

        it('should return the default logo path when no ID is provided', () => {
            const expectedPath = './assets/logo.png';
            expect(service.getGamePreviewImage(undefined)).toBe(expectedPath);
        });
    });
});
