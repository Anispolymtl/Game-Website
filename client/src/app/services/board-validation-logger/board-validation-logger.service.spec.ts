import { TestBed } from '@angular/core/testing';

import { BoardValidationLoggerService } from './board-validation-logger.service';

describe('BoardValidationLoggerService', () => {
    let service: BoardValidationLoggerService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(BoardValidationLoggerService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
