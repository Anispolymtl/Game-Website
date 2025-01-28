import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditingToolboxComponent } from './editing-toolbox.component';

describe('EditingToolboxComponent', () => {
    let component: EditingToolboxComponent;
    let fixture: ComponentFixture<EditingToolboxComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EditingToolboxComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(EditingToolboxComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
