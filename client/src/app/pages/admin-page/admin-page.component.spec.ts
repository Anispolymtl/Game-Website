import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Routes, provideRouter, RouterLink } from '@angular/router';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameInfo } from '@common/interfaces';
import { GameMode } from '@common/constants';
import { AdminPageComponent } from './admin-page.component';
import { By } from '@angular/platform-browser';

const routes: Routes = [];

describe('AdminPageComponent', () => {
    let component: AdminPageComponent;
    let fixture: ComponentFixture<AdminPageComponent>;
    let mockGameService: jasmine.SpyObj<CommunicationService>;

    const mockGames: GameInfo[] = [
        {
            id: 0,
            imageLink: '../../../assets/logo.png',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: 'blabla',
            descriptionText: 'Description0',
            size: 'SMALL',
            board: [],
        },
        {
            id: 1,
            imageLink: '../../../assets/logo.png',
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE',
            descriptionText: 'AHHHHHHHHHHgfhfghHHH',
            size: 'MEDIUM',
            board: [],
        },
        {
            id: 2,
            imageLink: '../../../assets/logo.png',
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE DU DERNIER',
            descriptionText: 'AHHHHHHHHHHH',
            size: 'LARGE',
            board: [],
        },
        {
            id: 5,
            imageLink: '../../../assets/logo.png',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: "MANQUE D'INSPIRATION",
            descriptionText: 'AHHHH    HHHHHHHHH',
            size: 'MEDIUM',
            board: [],
        },
    ];

    beforeEach(async () => {
        mockGameService = jasmine.createSpyObj('CommunicationService', ['getAllGames', 'updateGameVisibility', 'deleteGame']);
        mockGameService.getAllGames.and.returnValue(mockGames);

        await TestBed.configureTestingModule({
            imports: [AdminPageComponent, RouterLink],
            providers: [provideRouter(routes), { provide: CommunicationService, useValue: mockGameService }],
        }).compileComponents();

        fixture = TestBed.createComponent(AdminPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize games from the service', () => {
        expect(component.games).toEqual(mockGames);
    });

    it('should handle visibility change correctly', () => {
        const updatedGame = { id: 1, visibility: false };
        component.handleVisibilityChange(updatedGame);

        expect(mockGameService.updateGameVisibility).toHaveBeenCalledWith(updatedGame.id, updatedGame.visibility);
        expect(component.games.find((g) => g.id === updatedGame.id)?.visibility).toBe(false);
    });

    it('should handle game deletion correctly', () => {
        const deletedGame = { id: 1 };
        component.handleDeleteGame(deletedGame);

        expect(mockGameService.deleteGame).toHaveBeenCalledWith(deletedGame.id);
        expect(component.games.some((g) => g.id === deletedGame.id)).toBe(false);
    });

    it('should have correct text content for each button', () => {
        const button = fixture.debugElement.query(By.css('.new-game-button'));
        expect(button.nativeElement.textContent).toBe('Créer une nouvelle partie');
    });

    it('should have the correct routerLinks', () => {
        const button = fixture.debugElement.query(By.css('.new-game-button'));
        expect(button.attributes['routerLink']).toBe('/edit/3');
    });
});
