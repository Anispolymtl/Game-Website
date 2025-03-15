import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { BehaviorSubject, of } from 'rxjs';
import { ErrorPopupComponent } from './error-popup.component';
import { Log } from '@common/interfaces';

describe('ErrorPopupComponent', () => {
    let component: ErrorPopupComponent;
    let fixture: ComponentFixture<ErrorPopupComponent>;
    let errorPopupService: ErrorPopupService;
    let errorLogSubject: BehaviorSubject<Log>;

    beforeEach(async () => {
        errorLogSubject = new BehaviorSubject<Log>({ title: 'Test Error', errors: ['Test error message'] });
        const errorPopupServiceMock = {
            errorLog$: errorLogSubject.asObservable(),
            isLockError$: of(false),
            clearError: jasmine.createSpy('clearError').and.callFake(() => {
                errorLogSubject.next({ title: '', errors: [] });
            }),
        };
        // errorPopupService = jasmine.createSpyObj('ErrorPopupService', ['showError', 'clearError', 'showLockError'], {
        //             errorLog$: of({ title: '', errors: [] }),
        //             isLockError$: of(false),
        //         });
        await TestBed.configureTestingModule({
            imports: [ErrorPopupComponent],
            providers: [{ provide: ErrorPopupService, useValue: errorPopupServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(ErrorPopupComponent);
        component = fixture.componentInstance;
        errorPopupService = TestBed.inject(ErrorPopupService);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display error messages', () => {
        const errorLog: Log = { title: 'Test Error', errors: ['Test error message'] };
        component.errorLog = errorLog;
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['Test error message']);
    });

    it('should update error messages', () => {
        const initialErrorLog: Log = { title: 'Initial Error', errors: ['Initial error message'] };
        component.errorLog = initialErrorLog;
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['Initial error message']);

        const newErrorLog: Log = { title: 'New Error', errors: ['New error message'] };
        component.errorLog = newErrorLog;
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['New error message']);
    });

    it('should be visible when there is an error message', () => {
        component.errorLog = { title: 'Test Error', errors: ['Test error message'] };
        fixture.detectChanges();
        expect(component.isVisible).toBeTrue();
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
        errorLogSubject.next({ title: 'Initial Error', errors: ['Initial error message'] });
        fixture.detectChanges();
        expect(component.isVisible).toBeTrue();

        errorLogSubject.next({ title: '', errors: [] });
        fixture.detectChanges();
        expect(component.isVisible).toBeFalse();
    });

    it('should update error messages when error message changes', () => {
        errorLogSubject.next({ title: 'Initial Error', errors: ['Initial error message'] });
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['Initial error message']);

        errorLogSubject.next({ title: 'New Error', errors: ['New error message'] });
        fixture.detectChanges();
        expect(component.errorLog.errors).toEqual(['New error message']);
    });
});
