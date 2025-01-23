import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminPageTileComponent } from './admin-page-tile.component';

describe('AdminPageTileComponent', () => {
    let component: AdminPageTileComponent;
    let fixture: ComponentFixture<AdminPageTileComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AdminPageTileComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AdminPageTileComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
