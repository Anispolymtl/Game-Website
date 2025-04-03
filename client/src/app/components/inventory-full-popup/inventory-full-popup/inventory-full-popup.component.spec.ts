import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InventoryFullPopupComponent } from './inventory-full-popup.component';

describe('InventoryFullPopupComponent', () => {
    let component: InventoryFullPopupComponent;
    let fixture: ComponentFixture<InventoryFullPopupComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [InventoryFullPopupComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(InventoryFullPopupComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
