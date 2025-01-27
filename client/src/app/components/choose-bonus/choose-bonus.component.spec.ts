import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChooseBonusComponent } from './choose-bonus.component';

describe('ChooseBonusComponent', () => {
    let component: ChooseBonusComponent;
    let fixture: ComponentFixture<ChooseBonusComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ChooseBonusComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(ChooseBonusComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
