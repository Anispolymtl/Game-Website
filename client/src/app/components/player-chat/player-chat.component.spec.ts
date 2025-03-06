import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlayerChatComponent } from './player-chat.component';

describe('PlayerChatComponent', () => {
    let component: PlayerChatComponent;
    let fixture: ComponentFixture<PlayerChatComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [PlayerChatComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerChatComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
