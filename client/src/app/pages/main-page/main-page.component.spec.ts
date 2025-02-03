import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink, } from '@angular/router';
import { MainPageComponent } from './main-page.component';

describe('MainPageComponent', () => {
    let component: MainPageComponent;
    let fixture: ComponentFixture<MainPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [MainPageComponent, RouterLink],
            providers: [
                {
                    provide: ActivatedRoute,
                    useValue: {},
                },
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(MainPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have three buttons', () => {
        const BUTTON_COUNT = 3;
        const buttons = fixture.debugElement.queryAll(By.css('.custom-button'));
        expect(buttons.length).toBe(BUTTON_COUNT);
    });

    it('should have correct text content for each button', () => {
        const buttons = fixture.debugElement.queryAll(By.css('.custom-button'));
        expect(buttons[0].nativeElement.textContent).toBe('Joindre une partie');
        expect(buttons[1].nativeElement.textContent).toBe('Créer une partie');
        expect(buttons[2].nativeElement.textContent).toBe('Administrer les jeux');
    });

    it('should have the correct routerLinks', () => {
        const buttons = fixture.debugElement.queryAll(By.css('.custom-button'));
        expect(buttons[1].attributes['routerLink']).toBe('/game-creation');
        expect(buttons[2].attributes['routerLink']).toBe('/admin-page');
    });
});
