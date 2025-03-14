import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccessCodePopupComponent } from './access-code-popup.component';

describe('AccessCodePopupComponent', () => {
    let component: AccessCodePopupComponent;
    let fixture: ComponentFixture<AccessCodePopupComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AccessCodePopupComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(AccessCodePopupComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
