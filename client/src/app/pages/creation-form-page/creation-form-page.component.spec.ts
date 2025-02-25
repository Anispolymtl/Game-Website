import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ErrorAvatarPopupService } from '@app/services/error-avatar-popup/error-avatar-popup.service';
import { PlayerService } from '@app/services/player.service';
import { CreationFormPageComponent } from './creation-form-page.component';
import { BehaviorSubject } from 'rxjs';

describe('CreationFormPageComponent', () => {
    let component: CreationFormPageComponent;
    let fixture: ComponentFixture<CreationFormPageComponent>;
    let playerService: jasmine.SpyObj<PlayerService>;
    let routerSpy: jasmine.SpyObj<Router>;
    let errorAvatarPopupService: jasmine.SpyObj<ErrorAvatarPopupService>;
    const VALUE_ATTR = 4;
    const BONUS_ATTR = 6;
    let errorMessageSubject: BehaviorSubject<string>;

    beforeEach(async () => {
        playerService = jasmine.createSpyObj('PlayerService', ['setPlayer', 'setAttributes', 'getAttributes']);
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);
        errorMessageSubject = new BehaviorSubject<string>('Test error message');
        errorAvatarPopupService = jasmine.createSpyObj('ErrorAvatarPopupService', ['showError', 'clearError'], {
            errorMessage$: errorMessageSubject.asObservable(),
        });
        playerService.getAttributes.and.returnValue({
            vie: VALUE_ATTR,
            rapidite: VALUE_ATTR,
            attaque: VALUE_ATTR,
            defense: VALUE_ATTR,
        });

        await TestBed.configureTestingModule({
            imports: [CreationFormPageComponent], // Import the standalone component
            providers: [
                { provide: PlayerService, useValue: playerService },
                { provide: ActivatedRoute, useValue: { queryParams: { playerName: 'Test Player', avatar: 'test-avatar.png' } } },
                { provide: Router, useValue: routerSpy },
                { provide: ErrorAvatarPopupService, useValue: errorAvatarPopupService },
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

    it('should show error message if form is invalid', () => {
        component.characterForm.patchValue({
            name: '',
            avatar: '',
            selectedBonusAttribute: '',
            selectedDiceAttribute: '',
        });
        component.onConfirm();
        expect(errorAvatarPopupService.showError).toHaveBeenCalledWith(
            'Veuillez remplir tous les champs requis :\n Nom du personnage\n Avatar\n Attribut bonus\n Dé',
        );
    });

    it('should show error message if name is missing', () => {
        component.characterForm.patchValue({
            name: '',
            avatar: 'avatar1.png',
            selectedBonusAttribute: 'vie',
            selectedDiceAttribute: 'attaque',
        });
        component.onConfirm();
        expect(errorAvatarPopupService.showError).toHaveBeenCalledWith('Veuillez remplir tous les champs requis :\n Nom du personnage\n');
    });

    it('should show error message if avatar is missing', () => {
        component.characterForm.patchValue({
            name: 'Player1',
            avatar: '',
            selectedBonusAttribute: 'vie',
            selectedDiceAttribute: 'attaque',
        });
        component.onConfirm();
        expect(errorAvatarPopupService.showError).toHaveBeenCalledWith('Veuillez remplir tous les champs requis :\n Avatar\n');
    });

    it('should show error message if selectedBonusAttribute is missing', () => {
        component.characterForm.patchValue({
            name: 'Player1',
            avatar: 'avatar1.png',
            selectedBonusAttribute: '',
            selectedDiceAttribute: 'attaque',
        });
        component.onConfirm();
        expect(errorAvatarPopupService.showError).toHaveBeenCalledWith('Veuillez remplir tous les champs requis :\n Attribut bonus\n');
    });

    it('should show error message if selectedDiceAttribute is missing', () => {
        component.characterForm.patchValue({
            name: 'Player1',
            avatar: 'avatar1.png',
            selectedBonusAttribute: 'vie',
            selectedDiceAttribute: '',
        });
        component.onConfirm();
        expect(errorAvatarPopupService.showError).toHaveBeenCalledWith('Veuillez remplir tous les champs requis :\n Dé');
    });
});
