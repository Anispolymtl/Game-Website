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
});
