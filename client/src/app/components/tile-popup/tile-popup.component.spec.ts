import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TilePopupComponent } from './tile-popup.component';

describe('TilePopupComponent', () => {
    let component: TilePopupComponent;
    let fixture: ComponentFixture<TilePopupComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TilePopupComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(TilePopupComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
