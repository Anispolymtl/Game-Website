import { TestBed } from '@angular/core/testing';

import { TilePopupService } from './tile-popup.service';

describe('TilePopupService', () => {
    let service: TilePopupService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(TilePopupService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should initialize with empty strings', () => {
        expect(service.popupImageLink).toBe('');
        expect(service.popupTitle).toBe('');
        expect(service.popupDescription).toBe('');
    });

    it('should set popup details correctly', () => {
        service.setPopup('Test Title', 'Test Description', 'http://example.com/image.jpg');

        expect(service.popupTitle).toBe('Test Title');
        expect(service.popupDescription).toBe('Test Description');
        expect(service.popupImageLink).toBe('http://example.com/image.jpg');
    });

    it('should handle null values and set empty strings', () => {
        service.setPopup(null, null, null);

        expect(service.popupTitle).toBe('');
        expect(service.popupDescription).toBe('');
        expect(service.popupImageLink).toBe('');
    });

    it('should handle partial null values correctly', () => {
        service.setPopup('Test Title', null, 'http://example.com/image.jpg');

        expect(service.popupTitle).toBe('Test Title');
        expect(service.popupDescription).toBe('');
        expect(service.popupImageLink).toBe('http://example.com/image.jpg');
    });
});
