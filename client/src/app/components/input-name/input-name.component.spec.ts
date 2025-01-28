import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';

import { InputNameComponent } from './input-name.component';

describe('InputNameComponent', () => {
    let component: InputNameComponent;
    let fixture: ComponentFixture<InputNameComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [InputNameComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(InputNameComponent);
        component = fixture.componentInstance;
        component.nameControl = new FormControl('');
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
