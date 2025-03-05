import { TestBed } from '@angular/core/testing';

import { GameplayManagerService } from './gameplay-manager.service';

describe('GameplayManagerService', () => {
  let service: GameplayManagerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GameplayManagerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
