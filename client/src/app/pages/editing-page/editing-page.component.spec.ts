/* eslint-disable max-classes-per-file */
// we need to have 3 mock classes since the component has 3 child components
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { EditingToolboxComponent } from '@app/components/editing-toolbox/editing-toolbox.component';
import { SaveFormComponent } from '@app/components/save-form/save-form/save-form.component';
import { EditingPageComponent } from '@app/pages/editing-page/editing-page.component';

@Component({
    selector: 'app-save-form',
    standalone: true,
    template: '',
})
class MockSaveFormComponent {}

@Component({
    selector: 'app-board-container',
    standalone: true,
    template: '',
})
class MockBoardContainerComponent {}

@Component({
    selector: 'app-editing-toolbox',
    standalone: true,
    template: '',
})
class MockEditingToolboxComponent {}

describe('EditingPageComponent', () => {
    let component: EditingPageComponent;
    let fixture: ComponentFixture<EditingPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EditingPageComponent, SaveFormComponent, BoardContainerComponent, EditingToolboxComponent],
            providers: [provideHttpClient(), provideHttpClientTesting()],
        }).compileComponents();

        TestBed.overrideComponent(EditingPageComponent, {
            add: { imports: [MockSaveFormComponent] },
            remove: { imports: [SaveFormComponent] },
        });
        TestBed.overrideComponent(EditingPageComponent, {
            add: { imports: [MockBoardContainerComponent] },
            remove: { imports: [BoardContainerComponent] },
        });
        TestBed.overrideComponent(EditingPageComponent, {
            add: { imports: [MockEditingToolboxComponent] },
            remove: { imports: [EditingToolboxComponent] },
        });

        fixture = TestBed.createComponent(EditingPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
