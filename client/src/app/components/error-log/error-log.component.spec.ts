import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorLogComponent } from './error-log.component';
import { Log } from '@common/interfaces';
import { By } from '@angular/platform-browser';

describe('ErrorLogComponent', () => {
    let component: ErrorLogComponent;
    let fixture: ComponentFixture<ErrorLogComponent>;

    const mockLog: Log = {
        title: 'Mock Error Title',
        errors: ['Mock Error Message 1', 'Mock Error Message 2'],
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ErrorLogComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(ErrorLogComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        component.log = mockLog;
        fixture.detectChanges();
        expect(component).toBeTruthy();
    });

    it('should display the error title and messages', () => {
        component.log = mockLog;
        fixture.detectChanges();

        const titleElement = fixture.debugElement.query(By.css('h2'));
        const errorElements = fixture.debugElement.queryAll(By.css('li'));

        expect(titleElement).not.toBeNull();
        expect(titleElement.nativeElement.textContent).toContain(mockLog.title);
        expect(errorElements.length).toBe(mockLog.errors.length);
        expect(errorElements[0].nativeElement.textContent).toContain(mockLog.errors[0]);
        expect(errorElements[1].nativeElement.textContent).toContain(mockLog.errors[1]);
    });

    it('should display no errors if the errors array is empty', () => {
        const emptyLog: Log = { title: 'No Errors', errors: [] };
        component.log = emptyLog;
        fixture.detectChanges();

        const titleElement = fixture.debugElement.query(By.css('h2'));
        const errorElements = fixture.debugElement.queryAll(By.css('li'));

        expect(titleElement).not.toBeNull();
        expect(titleElement.nativeElement.textContent).toContain(emptyLog.title);
        expect(errorElements.length).toBe(0);
    });
});
