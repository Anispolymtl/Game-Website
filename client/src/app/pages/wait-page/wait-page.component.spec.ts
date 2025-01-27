import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { WaitPageComponent } from './wait-page.component';

describe('WaitPageComponent', () => {
    let component: WaitPageComponent;
    let fixture: ComponentFixture<WaitPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [WaitPageComponent],
            providers: [
                { provide: ActivatedRoute, useValue: { queryParams: of({ playerName: 'Test Player', avatar: 'test-avatar.png' }) } }
              ]        
        }).compileComponents();

        fixture = TestBed.createComponent(WaitPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
