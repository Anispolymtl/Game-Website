import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Routes, provideRouter, RouterLink } from '@angular/router';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { GameInfo } from '@common/interfaces';
import { GameMode } from '@common/constants';
import { AdminPageComponent } from './admin-page.component';
import { BehaviorSubject } from 'rxjs';
import { provideHttpClient } from '@angular/common/http'; // Import the necessary functions

const routes: Routes = [];

describe('AdminPageComponent', () => {
    let component: AdminPageComponent;
    let fixture: ComponentFixture<AdminPageComponent>;
    let mockAdminPageService: jasmine.SpyObj<AdminPageService>;
    let gameSubject: BehaviorSubject<GameInfo[]>;

    const mockGames: GameInfo[] = [
        {
            _id: '0',
            imageLink: '../../../assets/logo.png',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: 'blabla',
            description: 'Description0',
            size: 'SMALL',
            board: [],
        },
        {
            _id: '1',
            imageLink: '../../../assets/logo.png',
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE',
            description: 'AHHHHHHHHHHgfhfghHHH',
            size: 'MEDIUM',
            board: [],
        },
    ];

    beforeEach(async () => {
        gameSubject = new BehaviorSubject<GameInfo[]>(mockGames);
        mockAdminPageService = jasmine.createSpyObj('AdminPageService', ['loadGames', 'updateGame', 'deleteGame'], {
            games$: gameSubject.asObservable(),
            isSaving: false,
        });

        await TestBed.configureTestingModule({
            imports: [AdminPageComponent, RouterLink],
            providers: [
                provideRouter(routes),
                provideHttpClient(), // Provide the HttpClient
                { provide: AdminPageService, useValue: mockAdminPageService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(AdminPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize games from the service', () => {
        expect(mockAdminPageService.loadGames).toHaveBeenCalled();
        expect(component.games).toEqual(mockGames);
    });

    it('should update games list when service emits new values', () => {
        const newGames: GameInfo[] = [
            {
                _id: '2',
                imageLink: '../../../assets/logo.png',
                gameMode: GameMode.CTF,
                modifDate: new Date(),
                visibility: false,
                name: 'New Game',
                description: 'Description',
                size: 'LARGE',
                board: [],
            },
        ];
        gameSubject.next(newGames);
        fixture.detectChanges();
        expect(component.games).toEqual(newGames);
    });

    it('should handle visibility change correctly', () => {
        const updatedGame: GameInfo = {
            _id: '3',
            imageLink: '../../../assets/logo.png',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: 'blabla',
            description: 'Description0',
            size: 'SMALL',
            board: [],
        };
        component.handleVisibilityChange({ updatedGame });

        expect(mockAdminPageService.updateGame).toHaveBeenCalledWith(updatedGame);
    });

    it('should handle game deletion correctly', () => {
        const gameId = '1';
        component.handleDeleteGame(gameId);

        expect(mockAdminPageService.deleteGame).toHaveBeenCalledWith(gameId);
    });

    it('should show new game popup when handleNewGame is called', () => {
        expect(component.showNewGamePopup).toBeFalse();
        component.handleNewGame();
        expect(component.showNewGamePopup).toBeTrue();
    });

    it('should hide new game popup and reload games when cancelNewGame is called', () => {
        component.handleNewGame();
        expect(component.showNewGamePopup).toBeTrue();

        component.cancelNewGame({ isCanceled: true });
        expect(component.showNewGamePopup).toBeFalse();
        expect(mockAdminPageService.loadGames).toHaveBeenCalled();
    });

    it('should cleanup subscription on destroy', () => {
        const unsubscribeSpy = spyOn(component['subscription'], 'unsubscribe');
        component.ngOnDestroy();
        expect(unsubscribeSpy).toHaveBeenCalled();
    });
});
