import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AdminPageTileComponent } from './admin-page-tile.component';
import { BoardService } from '@app/services/board-service/board.service';
import { ValidBoardSizes, GameMode } from '@common/constants';
import { GameInfo } from '@common/interfaces';

describe('AdminPageTileComponent', () => {
    let component: AdminPageTileComponent;
    let fixture: ComponentFixture<AdminPageTileComponent>;
    let mockBoardService: jasmine.SpyObj<BoardService>;
    let mockRouter: jasmine.SpyObj<Router>;

    const mockGame: GameInfo = {
        id?: 0,
        imageLink: '../../../assets/logo.png',
        gameMode: GameMode.CTF,
        modifDate: new Date(),
        visibility: true,
        name: 'blabla',
        descriptionText: 'Description0',
        size: 'SMALL',
        board: [],
    };
    beforeEach(async () => {
        mockBoardService = jasmine.createSpyObj('BoardService', ['loadBoard']);
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        await TestBed.configureTestingModule({
            imports: [AdminPageTileComponent],
            providers: [
                { provide: Router, useValue: mockRouter },
                { provide: BoardService, useValue: mockBoardService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(AdminPageTileComponent);
        component = fixture.componentInstance;
        component.game = mockGame;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should handle visibility change correctly', () => {
        const spy = jasmine.createSpy();
        component.visibilityChanged.subscribe(spy);
        component.onVisibilityChange(mockGame);

        expect(spy).toHaveBeenCalledWith({
            id: mockGame.id,
            visibility: !mockGame.visibility,
        });
    });

    it('should handle deleting correctly', () => {
        const spy = jasmine.createSpy();
        component.deletedGame.subscribe(spy);
        component.onDeletedGame(mockGame);

        expect(spy).toHaveBeenCalledWith({ id: mockGame.id });
    });

    it('should handle hover states correctly', () => {
        component.onHover(mockGame.id);
        expect(component.hoveredGameId).toBe(mockGame.id);

        component.onLeave();
        expect(component.hoveredGameId).toBeNull();
    });

    it('should navigate to board editor correctly', () => {
        component.navigateToBoard(mockGame);

        expect(mockBoardService.loadBoard).toHaveBeenCalledWith(mockGame);
        expect(mockRouter.navigate).toHaveBeenCalledWith([`/edit/:${mockGame.id}`]);
    });

    it('should format board size correctly', () => {
        const expectedSize = `${ValidBoardSizes[mockGame.size][0]} x ${ValidBoardSizes[mockGame.size][1]}`;

        const result = component.getSizeAsString();

        expect(result).toBe(expectedSize);
    });
});
