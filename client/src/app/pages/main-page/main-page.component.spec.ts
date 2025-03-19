import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { MainPageComponent } from './main-page.component';

describe('MainPageComponent', () => {
    let component: MainPageComponent;
    let fixture: ComponentFixture<MainPageComponent>;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

        await TestBed.configureTestingModule({
            imports: [MainPageComponent],
            providers: [
                { provide: ActivatedRoute, useValue: {} },
                { provide: Router, useValue: routerSpy },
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

    describe('navigateToAdminPage', () => {
        it('should call getAllGames and navigate to admin page', () => {
            component.navigateToAdminPage();
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin-page']);
        });
    });

    describe('navigateToGamePage', () => {
        it('should call getAllGames and navigate to game creation page', () => {
            component.navigateToGamePage();
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/game-creation']);
        });
    });

    it('should navigate to join page', () => {
        component.navigateToJoinPage();
        expect(component.showJoinGamePopup).toBeTrue();
    });

    it('should cancel join page', () => {
        component.cancelJoinGame({ isCanceled: true });
        expect(component.showJoinGamePopup).toBeFalse();
    });
});
