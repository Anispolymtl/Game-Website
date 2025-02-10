import { TestBed } from '@angular/core/testing';

import { GenericTypeGeneratorService } from './generic-type-generator.service';

describe('GenericTypeGeneratorService', () => {
  let service: GenericTypeGeneratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GenericTypeGeneratorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
