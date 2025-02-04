import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Routes, provideRouter, RouterLink } from '@angular/router';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameInfo } from '@common/interfaces';
import { gameMode } from '@common/constants';
import { AdminPageComponent } from './admin-page.component';
import { BehaviorSubject } from 'rxjs';

const routes: Routes = [];

describe('AdminPageComponent', () => {
    let component: AdminPageComponent;
    let fixture: ComponentFixture<AdminPageComponent>;
    let mockCommService: jasmine.SpyObj<CommunicationService>;
    let gameSubject: BehaviorSubject<GameInfo[]>;

    const mockGames: GameInfo[] = [
        {
            id: 0,
            imageLink: '../../../assets/logo.png',
            gameMode: gameMode.CTF,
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
            gameMode: gameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE',
            descriptionText: 'AHHHHHHHHHHgfhfghHHH',
            size: 'MEDIUM',
            board: [],
        },
    ];

    beforeEach(async () => {
        gameSubject = new BehaviorSubject<GameInfo[]>(mockGames);
        mockCommService = jasmine.createSpyObj('CommunicationService', ['updateGameVisibility', 'deleteGame'], {
            games$: gameSubject.asObservable(),
        });

        await TestBed.configureTestingModule({
            imports: [AdminPageComponent, RouterLink],
            providers: [provideRouter(routes), { provide: CommunicationService, useValue: mockCommService }],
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

    it('should update games list when service emits new values', () => {
        const newGames: GameInfo[] = [
            {
                id: 2,
                imageLink: '../../../assets/logo.png',
                gameMode: gameMode.CTF,
                modifDate: new Date(),
                visibility: false,
                name: 'New Game',
                descriptionText: 'Description',
                size: 'LARGE',
                board: [],
            },
        ];
        gameSubject.next(newGames); // Simulate new data from the service
        fixture.detectChanges();
        expect(component.games).toEqual(newGames);
    });

    it('should handle visibility change correctly', () => {
        const updatedGame = { id: 1, visibility: false };
        component.handleVisibilityChange(updatedGame);

        expect(mockCommService.updateGameVisibility).toHaveBeenCalledWith(updatedGame.id, updatedGame.visibility);
    });

    it('should handle game deletion correctly', () => {
        const deletedGame = { id: 1 };
        component.handleDeleteGame(deletedGame);

        expect(mockCommService.deleteGame).toHaveBeenCalledWith(deletedGame.id);
    });

    it('should show new game popup when handleNewGame is called', () => {
        expect(component.showNewGamePopup).toBeFalse();
        component.handleNewGame();
        expect(component.showNewGamePopup).toBeTrue();
    });

    it('should hide new game popup when cancelNewGame is called', () => {
        component.handleNewGame();
        expect(component.showNewGamePopup).toBeTrue();

        component.cancelNewGame({ isCanceled: true });
        expect(component.showNewGamePopup).toBeFalse();
    });
});
