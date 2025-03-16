import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { BoardService } from '@app/services/board/board.service';
import { CommunicationService } from '@app/services/communication/communication.service';
import { ImageService } from '@app/services/image/image.service';
import { GameMode, ValidBoardSizes } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { of, throwError } from 'rxjs';
import { GameInfoTileComponent } from './game-info-tile.component';

describe('GameInfoTileComponent', () => {
    let component: GameInfoTileComponent;
    let fixture: ComponentFixture<GameInfoTileComponent>;
    let mockBoardService: jasmine.SpyObj<BoardService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockImageService = jasmine.createSpyObj('ImageService', ['getGamePreviewImage']);
    let mockCommunicationService = jasmine.createSpyObj('CommunicationService', ['getGame']);
    let mockAdminService = jasmine.createSpyObj('AdminPageService', ['loadGames']);

    let mockGame: GameInfo;

    beforeEach(async () => {
        mockBoardService = jasmine.createSpyObj('BoardService', ['loadBoard']);
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        mockImageService = jasmine.createSpyObj('ImageService', ['getGamePreviewImage']);
        mockCommunicationService = jasmine.createSpyObj('CommunicationService', ['getGame']);
        mockAdminService = jasmine.createSpyObj('AdminPageService', ['loadGames']);

        await TestBed.configureTestingModule({
            imports: [GameInfoTileComponent],
            providers: [
                { provide: Router, useValue: mockRouter },
                { provide: BoardService, useValue: mockBoardService },
                { provide: ImageService, useValue: mockImageService },
                { provide: CommunicationService, useValue: mockCommunicationService },
                { provide: AdminPageService, useValue: mockAdminService },
            ],
        }).compileComponents();

        mockImageService.getGamePreviewImage.and.returnValue('mock-image-url');
        mockCommunicationService.getGame.and.returnValue(of(mockGame));
        mockGame = {
            _id: '0',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: 'blabla',
            description: 'Description0',
            size: 'SMALL',
            board: [],
        };

        fixture = TestBed.createComponent(GameInfoTileComponent);
        component = fixture.componentInstance;
        component.game = mockGame;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with correct image URL', () => {
        expect(mockImageService.getGamePreviewImage).toHaveBeenCalledWith(mockGame._id);
        expect(component.imageUrl()).toBe('mock-image-url');
    });

    it('should not select invalid game', () => {
        component.game._id = undefined;
        component.onGameSelect();
        expect(mockCommunicationService.getGame).not.toHaveBeenCalled();
    });

    it('should not attempt to delete game with undefined id', () => {
        component.game._id = undefined;
        component.onDeletedGame(undefined);
        expect(mockCommunicationService.getGame).not.toHaveBeenCalled();
    });

    it('should handle visibility change correctly', () => {
        const updatedGame = { ...mockGame };
        const spy = jasmine.createSpy();
        component.visibilityChanged.subscribe(spy);

        component.onVisibilityChange(updatedGame);

        expect(spy).toHaveBeenCalledWith({ updatedGame: { ...updatedGame, visibility: !mockGame.visibility } });
    });

    it('should handle game selection for visible game', fakeAsync(() => {
        mockCommunicationService.getGame.and.returnValue(of({ ...mockGame, visibility: true }));
        const spy = jasmine.createSpy();
        component.gameSelected.subscribe(spy);

        component.onGameSelect();
        tick();

        expect(spy).toHaveBeenCalledWith(mockGame);
    }));

    // it('should handle game selection for invisible game', fakeAsync(() => {
    //     mockCommunicationService.getGame.and.returnValue(of({ ...mockGame, visibility: false }));
    //     const spy = jasmine.createSpy();
    //     component.gameSelectedInvalid.subscribe(spy);
    //     spyOn(window, 'alert');

    //     component.onGameSelect();
    //     tick();

    //     expect(spy).toHaveBeenCalled();
    //     expect(window.alert).toHaveBeenCalledWith("Le jeux que vous avez choisi n'est plus disponnible.");
    // }));

    // it('should handle game selection error', fakeAsync(() => {
    //     const errorMessage = 'Test error';
    //     mockCommunicationService.getGame.and.returnValue(throwError(() => errorMessage));
    //     spyOn(window, 'alert');

    //     component.onGameSelect();
    //     tick();

    //     expect(window.alert).toHaveBeenCalledWith(`Erreur: ${errorMessage}`);
    // }));

    it('should handle deleting game successfully', fakeAsync(() => {
        const spy = jasmine.createSpy();
        component.deletedGame.subscribe(spy);

        component.onDeletedGame(mockGame._id);
        tick();

        expect(spy).toHaveBeenCalledWith(mockGame._id);
    }));

    it('should handle deleting already deleted game', fakeAsync(() => {
        mockCommunicationService.getGame.and.returnValue(throwError(() => 'Game not found'));
        spyOn(window, 'alert');

        component.onDeletedGame(mockGame._id);
        tick();

        expect(mockAdminService.loadGames).toHaveBeenCalled();
    }));

    it('should handle hover states correctly', () => {
        component.onHover(mockGame.name);
        expect(component.hoveredGameName).toBe(mockGame.name);

        component.onLeave();
        expect(component.hoveredGameName).toBeNull();
    });

    // it('should navigate to board editor correctly', () => {
    //     component.navigateToBoard(mockGame);

    //     expect(mockBoardService.loadBoard).toHaveBeenCalledWith(mockGame);
    //     expect(mockRouter.navigate).toHaveBeenCalledWith(['/edit']);
    // });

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

    it('should emit gameSelectedInvalid if res.visibility is false', fakeAsync(() => {
        spyOn(component.gameSelectedInvalid, 'emit');
        const mockResponse: GameInfo = {
            _id: '0',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: false,
            name: 'blabla',
            description: 'Description0',
            size: 'SMALL',
            board: [],
        };
        mockCommunicationService.getGame.and.returnValue(of(mockResponse));
        component.onGameSelect();
        tick();
        expect(component.gameSelectedInvalid.emit).toHaveBeenCalled();
    }));
});
