import { TestBed } from '@angular/core/testing';

import { GameplayHelperService } from './gameplay-helper.service';

describe('GameplayHelperService', () => {
    let service: GameplayHelperService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(GameplayHelperService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
