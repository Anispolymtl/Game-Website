import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorAvatarPopupService } from '@app/services/error-avatar-popup/error-avatar-popup.service';
import { BehaviorSubject } from 'rxjs';
import { ErrorAvatarPopupComponent } from './error-avatar-popup.component';

describe('ErrorPopupComponent', () => {
    let component: ErrorAvatarPopupComponent;
    let fixture: ComponentFixture<ErrorAvatarPopupComponent>;
    let errorPopupService: ErrorAvatarPopupService;
    let errorMessageSubject: BehaviorSubject<string>;

    beforeEach(async () => {
        errorMessageSubject = new BehaviorSubject<string>('Test error message');
        const errorPopupServiceMock = {
            errorMessage$: errorMessageSubject.asObservable(),
            clearError: jasmine.createSpy('clearError').and.callFake(() => {
                errorMessageSubject.next('');
            }),
        };

        await TestBed.configureTestingModule({
            imports: [ErrorAvatarPopupComponent],
            providers: [{ provide: ErrorAvatarPopupService, useValue: errorPopupServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(ErrorAvatarPopupComponent);
        component = fixture.componentInstance;
        errorPopupService = TestBed.inject(ErrorAvatarPopupService);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display the error message', () => {
        const compiled = fixture.nativeElement;
        expect(compiled.querySelector('.error-popup').textContent).toContain('Test error message');
    });

    it('should be visible when there is an error message', () => {
        expect(component.isVisible).toBeTrue();
    });

    it('should split the error message into lines', () => {
        expect(component.errorMessages).toEqual(['Test error message']);
    });

    it('should call clearError when closePopup is called', () => {
        component.closePopup();
        expect(errorPopupService.clearError).toHaveBeenCalled();
    });

    it('should hide the popup when clearError is called', () => {
        component.closePopup();
        fixture.detectChanges();
        expect(component.isVisible).toBeFalse();
    });

    it('should update visibility when error message changes', () => {
        errorMessageSubject.next('Initial error message');
        fixture.detectChanges();
        expect(component.isVisible).toBeTrue();

        errorMessageSubject.next('');
        fixture.detectChanges();
        expect(component.isVisible).toBeFalse();
    });

    it('should update error messages when error message changes', () => {
        errorMessageSubject.next('Initial error message');
        fixture.detectChanges();
        expect(component.errorMessages).toEqual(['Initial error message']);

        errorMessageSubject.next('New error message');
        fixture.detectChanges();
        expect(component.errorMessages).toEqual(['New error message']);
    });
});
