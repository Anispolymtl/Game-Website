import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditingToolboxComponent } from './editing-toolbox.component';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

describe('EditingToolboxComponent', () => {
    let component: EditingToolboxComponent;
    let fixture: ComponentFixture<EditingToolboxComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EditingToolboxComponent],
            providers: [provideHttpClient(), provideHttpClientTesting()],
        }).compileComponents();

        fixture = TestBed.createComponent(EditingToolboxComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should call preventDefault on the event', () => {
        const div = document.createElement('div');
        div.addEventListener('contextmenu', component.preventDefault);
        const event = new MouseEvent('contextmenu', { cancelable: true });
        div.dispatchEvent(event);
        expect(event.defaultPrevented).toBeTrue();
    });
});
