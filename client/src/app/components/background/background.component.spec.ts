import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BACKGROUNDComponent } from './background.component';

describe('BACKGROUNDComponent', () => {
  let component: BACKGROUNDComponent;
  let fixture: ComponentFixture<BACKGROUNDComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BACKGROUNDComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BACKGROUNDComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
