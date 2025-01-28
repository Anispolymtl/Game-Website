import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InitialAttributesComponent } from './initial-attributes.component';

describe('InitialAttributesComponent', () => {
    let component: InitialAttributesComponent;
    let fixture: ComponentFixture<InitialAttributesComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [InitialAttributesComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(InitialAttributesComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
