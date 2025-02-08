import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { GameCreationPageComponent } from './game-creation-page.component';
import { of } from 'rxjs';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('GameCreationPageComponent', () => {
    let component: GameCreationPageComponent;
    let fixture: ComponentFixture<GameCreationPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameCreationPageComponent, HttpClientTestingModule],
            providers: [{ provide: ActivatedRoute, useValue: { queryParams: of({}) } }, AdminPageService],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCreationPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
