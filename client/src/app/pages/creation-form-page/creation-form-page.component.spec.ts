import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PlayerService } from '@app/services/player/player.service';
import { CreationFormPageComponent } from './creation-form-page.component';

describe('CreationFormPageComponent', () => {
    let component: CreationFormPageComponent;
    let fixture: ComponentFixture<CreationFormPageComponent>;
    let playerService: jasmine.SpyObj<PlayerService>;
    let routerSpy: jasmine.SpyObj<Router>;
    const VALUE_ATTR = 4;
    const BONUS_ATTR = 6;

    beforeEach(async () => {
        playerService = jasmine.createSpyObj('PlayerService', ['setPlayer', 'setAttributes', 'getAttributes']);
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);
        playerService.getAttributes.and.returnValue({
            vie: VALUE_ATTR,
            rapidite: VALUE_ATTR,
            attaque: VALUE_ATTR,
            defense: VALUE_ATTR,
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

    it('should update the correct attribute when onChange is called', () => {
        component.characterForm.patchValue({ selectedBonusAttribute: 'vie' });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'changeAttributeValue');
        component.onChange();
        fixture.detectChanges();
        expect(component['changeAttributeValue']).toHaveBeenCalledWith('vie', 2);
        expect(component.characterForm.get('rapidite')?.value).toBe(VALUE_ATTR);
    });

    it('should update vie when onChange is called', () => {
        component.characterForm.patchValue({ selectedBonusAttribute: 'rapidite' });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'changeAttributeValue');
        component.onChange();
        fixture.detectChanges();
        expect(component['changeAttributeValue']).toHaveBeenCalledWith('rapidite', 2);
        expect(component.characterForm.get('vie')?.value).toBe(VALUE_ATTR);
    });

    it('should correctly update the attribute value using changeAttributeValue', () => {
        component.characterForm.patchValue({ vie: VALUE_ATTR, rapidite: VALUE_ATTR });
        component['changeAttributeValue']('vie', 2);
        expect(component.characterForm.get('vie')?.value).toBe(BONUS_ATTR);
        expect(component.characterForm.get('rapidite')?.value).toBe(VALUE_ATTR);
    });

    it('should apply d4 to defense is attaque is chosen as d6', () => {
        component.characterForm.patchValue({ selectedDiceAttribute: 'attaque' });
        component.applyDice();
        expect(component.characterForm.get('selectedD4')?.value).toBe('defense');
    });

    it('should apply d4 to attaque is defense is chosen as d6', () => {
        component.characterForm.patchValue({ selectedDiceAttribute: 'defense' });
        component.applyDice();
        expect(component.characterForm.get('selectedD4')?.value).toBe('attaque');
    });

    it('should call playerService methods on confirm', () => {
        component.characterForm.patchValue({
            name: 'Player1',
            avatar: 'avatar1.png',
            selectedBonusAttribute: 'vie',
            selectedDiceAttribute: 'attaque',
        });
        component.onConfirm();
        expect(playerService.setPlayer).toHaveBeenCalledWith('Player1', 'avatar1.png');
        expect(playerService.setAttributes).toHaveBeenCalled();
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/wait'], { queryParams: { playerName: 'Player1', avatar: 'avatar1.png' } });
    });
});
