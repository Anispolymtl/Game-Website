import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WaitRoomPlayerComponent } from './wait-room-player.component';

describe('WaitRoomPlayerComponent', () => {
  let component: WaitRoomPlayerComponent;
  let fixture: ComponentFixture<WaitRoomPlayerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WaitRoomPlayerComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WaitRoomPlayerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
