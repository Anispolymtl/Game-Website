import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { CreationFormPageComponent } from './creation-form-page.component';

describe('CreationFormPageComponent', () => {
    let component: CreationFormPageComponent;
    let fixture: ComponentFixture<CreationFormPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CreationFormPageComponent],
            providers: [{ provide: ActivatedRoute, useValue: { queryParams: { playerName: 'Test Player', avatar: 'test-avatar.png' } } }],
        }).compileComponents();

        fixture = TestBed.createComponent(CreationFormPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
