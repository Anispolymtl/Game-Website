import { TestBed } from '@angular/core/testing';

import { BoardValidationService } from './board-validation.service';

describe('BoardValidationService', () => {
    let service: BoardValidationService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(BoardValidationService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
