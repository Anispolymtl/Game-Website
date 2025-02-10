import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorLogComponent } from './error-log.component';
import { Log } from '@common/interfaces';

describe('ErrorLogComponent', () => {
    let component: ErrorLogComponent;
    let fixture: ComponentFixture<ErrorLogComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ErrorLogComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(ErrorLogComponent);
        component = fixture.componentInstance;
        component.log = { title: 'Error Title', errors: ['Error Message'] } as Log;

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
