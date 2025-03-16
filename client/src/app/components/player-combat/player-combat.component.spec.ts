import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlayerCombatComponent } from './player-combat.component';

describe('PlayerCombatComponent', () => {
    let component: PlayerCombatComponent;
    let fixture: ComponentFixture<PlayerCombatComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [PlayerCombatComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerCombatComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
