import { TestBed } from '@angular/core/testing';
import { GameLogService } from './gamelog.service';

describe('GamelogService', () => {
    let service: GameLogService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(GameLogService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
