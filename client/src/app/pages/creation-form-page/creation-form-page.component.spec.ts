import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { CreationFormPageComponent } from './creation-form-page.component';
import { PlayerService } from '@app/services/player.service';
import { FormBuilder } from '@angular/forms';

describe('CreationFormPageComponent', () => {
    let component: CreationFormPageComponent;
    let fixture: ComponentFixture<CreationFormPageComponent>;
    let playerService: jasmine.SpyObj<PlayerService>;
    let routerSpy: jasmine.SpyObj<Router>;
    const VALUEATTR = 4;

    beforeEach(async () => {
        playerService = jasmine.createSpyObj('PlayerService', ['setPlayer', 'setAttributes', 'getAttributes']);
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);
        playerService.getAttributes.and.returnValue({
            vie: VALUEATTR,
            rapidite: VALUEATTR,
            attaque: VALUEATTR,
            defense: VALUEATTR,
        });

        await TestBed.configureTestingModule({
            imports: [CreationFormPageComponent],
            providers: [
                { provide: ActivatedRoute, useValue: { queryParams: { playerName: 'Test Player', avatar: 'test-avatar.png' } } },
                { provide: PlayerService, useValue: playerService },
                { provide: Router, useValue: routerSpy },
                FormBuilder,
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(CreationFormPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should update the selected avatar when changeImg is called', () => {
        component.changeImg(1);
        expect(component.images[component.currentImg].visible).toBeTrue();
    });

    it('should reset currentImg to 0 when exceeding last image index', () => {
        component.currentImg = component.images.length - 1;
        component.changeImg(1);
        expect(component.currentImg).toBe(0);
    });

    it('should reset currentImg to the last index when index lower than 0', () => {
        component.currentImg = 0;
        component.changeImg(-1);
        expect(component.currentImg).toBe(component.images.length - 1);
    });
});
