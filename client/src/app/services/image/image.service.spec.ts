import { TestBed } from '@angular/core/testing';
import { SERVER_URL } from '@common/constants';
import { ItemType, TileType } from '@common/enums';
import { ImageService } from './image.service';

describe('ImageService', () => {
    let service: ImageService;
    let originalDateGetTime: () => number;
    const randValue = 123456789;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(ImageService);

        originalDateGetTime = Date.prototype.getTime;
        Date.prototype.getTime = jasmine.createSpy().and.returnValue(randValue);
    });

    afterEach(() => {
        Date.prototype.getTime = originalDateGetTime;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getTileImage', () => {
        it('should return the correct image path for a given tile type', () => {
            const tileTpe = TileType.WATER;
            const expectedPath = `./assets/tiles/${tileTpe}.png`;
            expect(service.getTileImage(tileTpe)).toBe(expectedPath);
        });
    });

    describe('getItemImage', () => {
        it('should return the correct image path for a given item type', () => {
            const tileItem = ItemType.ATTRIBUTE1;
            const expectedPath = `./assets/items/${tileItem}.png`;
            expect(service.getItemImage(tileItem)).toBe(expectedPath);
        });

        it('should return an empty string if the given item type is NONE', () => {
            const tileItem = ItemType.NONE;
            const expectedPath = '';
            expect(service.getItemImage(tileItem)).toBe(expectedPath);
        });
    });

    describe('getAvatarImage', () => {
        it('should return the correct image path for a given Avatar', () => {
            const avatarNumber = 2;
            const expectedPath = `./assets/avatars/${avatarNumber}.png`;
            expect(service.getAvatarImage(avatarNumber)).toBe(expectedPath);
        });
    });

    describe('getGamePreviewImage', () => {
        it('should return correct URL with valid game ID', () => {
            const gameId = 'game123';
            const timestamp = new Date().getTime();
            const expectedUrl = `${SERVER_URL}/game123.webp?t=${timestamp}`;

            const result = service.getGamePreviewImage(gameId);

            expect(result).toEqual(expectedUrl);
        });

        it('should handle undefined game ID', () => {
            const gameId = undefined;
            const timestamp = new Date().getTime();
            const expectedUrl = `${SERVER_URL}/undefined.webp?t=${timestamp}`;

            const result = service.getGamePreviewImage(gameId);

            expect(result).toEqual(expectedUrl);
        });
    });
    it('should correctly get avatar image', () => {
        const AVATAR_NUMBER = 1;
        expect(service.getAvatarImage(AVATAR_NUMBER)).toBe(`./assets/avatars/${AVATAR_NUMBER}.png`);
        expect(service.getAvatarImage(undefined)).toBe('');
    });
});
