/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { BoardService } from '@app/services/board/board.service';
import { CommunicationService } from '@app/services/communication/communication.service';
import { ImageService } from '@app/services/image/image.service';
import { ValidBoardSizes } from '@common/constants';
import { GameMode } from '@common/enums';
import { GameInfo } from '@common/interfaces';
import { of, throwError } from 'rxjs';
import { GameInfoTileComponent } from './game-info-tile.component';

describe('GameInfoTileComponent', () => {
    let component: GameInfoTileComponent;
    let fixture: ComponentFixture<GameInfoTileComponent>;
    let mockBoardService: jasmine.SpyObj<BoardService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockImageService: jasmine.SpyObj<ImageService>;
    let mockCommunicationService: jasmine.SpyObj<CommunicationService>;
    let mockAdminService: jasmine.SpyObj<AdminPageService>;

    let mockGame: GameInfo;

    beforeEach(async () => {
        mockBoardService = jasmine.createSpyObj('BoardService', ['loadGameInfo']);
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

        const expectedGame = { ...updatedGame, visibility: !mockGame.visibility };
        expect(spy).toHaveBeenCalledWith(expectedGame);
    });

    it('should handle game selection for visible game', fakeAsync(() => {
        mockCommunicationService.getGame.and.returnValue(of({ ...mockGame, visibility: true }));
        const spy = jasmine.createSpy();
        component.gameSelected.subscribe(spy);

        component.onGameSelect();
        tick();

        expect(spy).toHaveBeenCalledWith(mockGame);
    }));

    it('should handle game selection error', fakeAsync(() => {
        mockCommunicationService.getGame.and.returnValue(throwError(() => Error));

        component.onGameSelect();
        tick();

        expect(mockAdminService.loadGames).toHaveBeenCalled();
    }));

    it('should handle deleting game successfully', fakeAsync(() => {
        const spy = jasmine.createSpy();
        component.deletedGame.subscribe(spy);

        component.onDeletedGame(mockGame._id);
        tick();

        expect(spy).toHaveBeenCalledWith(mockGame._id);
    }));

    it('should handle deleting already deleted game', fakeAsync(() => {
        mockCommunicationService.getGame.and.returnValue(throwError(() => Error));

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

    it('should navigate to board editor correctly', () => {
        component.navigateToBoard(mockGame);

        expect(mockBoardService.loadGameInfo).toHaveBeenCalledWith(mockGame);
        expect(mockRouter.navigate).toHaveBeenCalledWith(['/edit']);
    });

    it('should format board size correctly', () => {
        const expectedSize = `${ValidBoardSizes[mockGame.size][0]} x ${ValidBoardSizes[mockGame.size][1]}`;
        const result = component.getSizeAsString();
        expect(result).toBe(expectedSize);
    });

    it('should emit gameSelected when onGameSelect is called', fakeAsync(() => {
        spyOn(component.gameSelected, 'emit');

        component.game = mockGame;

        mockCommunicationService.getGame.and.returnValue(of(component.game));

        component.onGameSelect();
        tick();

        expect(component.gameSelected.emit).toHaveBeenCalledWith(component.game);
    }));

    it('should emit gameSelectedInvalid if res.visibility is false', fakeAsync(() => {
        spyOn(component.gameSelectedInvalid, 'emit');
        mockGame.visibility = false;
        mockCommunicationService.getGame.and.returnValue(of(mockGame));
        component.onGameSelect();
        tick();
        expect(component.gameSelectedInvalid.emit).toHaveBeenCalled();
    }));
});
