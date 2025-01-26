import { TestBed } from '@angular/core/testing';

import { PaintingToolService } from './painting-tool.service';

describe('PaintingServiceService', () => {
    let service: PaintingToolService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(PaintingToolService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
