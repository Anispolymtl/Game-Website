import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditingPageComponent } from '@app/pages/editing-page/editing-page.component';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { Component } from '@angular/core';

@Component({
    selector: 'app-save-form',
    standalone: true,
    template: '',
})
class MockSaveFormComponent {}

describe('EditingPageComponent', () => {
    let component: EditingPageComponent;
    let fixture: ComponentFixture<EditingPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EditingPageComponent, MockSaveFormComponent],
            providers: [provideHttpClient(), provideHttpClientTesting()],
        }).compileComponents();

        fixture = TestBed.createComponent(EditingPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
