import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BoardService } from '@app/services/board/board.service';
import { GameMode, ValidBoardSizes } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { GameInfoTileComponent } from './game-info-tile.component';

describe('GameInfoTileComponent', () => {
    let component: GameInfoTileComponent;
    let fixture: ComponentFixture<GameInfoTileComponent>;
    let mockBoardService: jasmine.SpyObj<BoardService>;
    let mockRouter: jasmine.SpyObj<Router>;

    const mockGame: GameInfo = {
        _id: '0',
        gameMode: GameMode.CTF,
        modifDate: new Date(),
        visibility: true,
        name: 'blabla',
        description: 'Description0',
        size: 'SMALL',
        board: [],
    };

    beforeEach(async () => {
        mockBoardService = jasmine.createSpyObj('BoardService', ['loadBoard']);
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        await TestBed.configureTestingModule({
            imports: [GameInfoTileComponent],
            providers: [
                { provide: Router, useValue: mockRouter },
                { provide: BoardService, useValue: mockBoardService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameInfoTileComponent);
        component = fixture.componentInstance;
        component.game = mockGame;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should handle visibility change correctly', () => {
        const updatedGame: GameInfo = {
            _id: '1',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: 'blabla',
            description: 'Description0',
            size: 'SMALL',
            board: [],
        };

        const spy = jasmine.createSpy();
        component.visibilityChanged.subscribe(spy);
        component.onVisibilityChange(updatedGame);

        expect(spy).toHaveBeenCalledWith({ updatedGame });
    });

    it('should handle deleting correctly', () => {
        const spy = jasmine.createSpy();
        component.deletedGame.subscribe(spy);
        component.onDeletedGame(mockGame._id);

        expect(spy).toHaveBeenCalledWith(mockGame._id);
    });

    it('should handle hover states correctly', () => {
        component.onHover(mockGame.name);
        expect(component.hoveredGameName).toBe(mockGame.name);

        component.onLeave();
        expect(component.hoveredGameName).toBeNull();
    });

    it('should navigate to board editor correctly', () => {
        component.navigateToBoard(mockGame);

        expect(mockBoardService.loadBoard).toHaveBeenCalledWith(mockGame);
        expect(mockRouter.navigate).toHaveBeenCalledWith(['/edit']);
    });

    it('should format board size correctly', () => {
        const expectedSize = `${ValidBoardSizes[mockGame.size][0]} x ${ValidBoardSizes[mockGame.size][1]}`;

        const result = component.getSizeAsString();

        expect(result).toBe(expectedSize);
    });
    it('should emit gameSelected event when onGameSelect is called', () => {
        const spy = jasmine.createSpy();
        component.gameSelected.subscribe(spy);

        component.onGameSelect();

        expect(spy).toHaveBeenCalledWith(mockGame);
    });
});
