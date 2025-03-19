import { ElementRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { BoardService } from '@app/services/board/board.service';
import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { BOARD_VISUAL_HEIGHT, BOARD_VISUAL_WIDTH } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import html2canvas from 'html2canvas';
import { BehaviorSubject } from 'rxjs';
import { BoardComponent } from './board.component';

describe('BoardComponent', () => {
    let component: BoardComponent;
    let fixture: ComponentFixture<BoardComponent>;
    let mockBoardService: jasmine.SpyObj<BoardService>;
    let mockPaintingToolService: jasmine.SpyObj<PaintingToolService>;
    let mockGameplayManagerService: jasmine.SpyObj<GameplayManagerService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let subject: BehaviorSubject<void>;

    // Constants to avoid magic numbers
    const BOARD_HEIGHT = 10;
    const BOARD_WIDTH = 10;
    const TEST_ARRAY_SIZE = 5;
    const EDIT_URL = '/edit';
    const GAME_URL = '/game';
    const ADMIN_URL = '/admin-page';

    const createComponent = () => {
        fixture = TestBed.createComponent(BoardComponent);
        component = fixture.componentInstance;
        component.captureElement = { nativeElement: document.createElement('div') } as ElementRef;
        fixture.detectChanges();
    };

    beforeEach(async () => {
        mockBoardService = jasmine.createSpyObj('BoardService', ['getScreenshotObservable', 'loadBoard', 'uploadImage', 'loadGameInfo'], {
            height: BOARD_HEIGHT,
            width: BOARD_WIDTH,
        });
        mockPaintingToolService = jasmine.createSpyObj('PaintingToolService', ['handleTileAction']);
        mockGameplayManagerService = jasmine.createSpyObj('GameplayManagerService', ['handleTileAction']);
        mockRouter = jasmine.createSpyObj('Router', ['navigate'], { url: EDIT_URL });

        subject = new BehaviorSubject<void>(undefined);
        mockBoardService.getScreenshotObservable.and.returnValue(subject.asObservable());

        spyOn(sessionStorage, 'getItem').and.returnValue(null);
        Object.defineProperty(mockBoardService, 'board', {
            get: jasmine.createSpy().and.throwError('Test error'),
        });

        await TestBed.configureTestingModule({
            imports: [BoardComponent],
            providers: [
                { provide: BoardService, useValue: mockBoardService },
                { provide: PaintingToolService, useValue: mockPaintingToolService },
                { provide: GameplayManagerService, useValue: mockGameplayManagerService },
                { provide: Router, useValue: mockRouter },
            ],
        }).compileComponents();

        spyOn(html2canvas, 'call' as never).and.returnValue(
            Promise.resolve({
                toBlob: (callback: (blob: Blob | null) => void) => {
                    callback(new Blob([''], { type: 'image/png' }));
                },
            } as HTMLCanvasElement) as never,
        );
        spyOn(console, 'debug');
    });

    it('should create', () => {
        createComponent();
        expect(component).toBeTruthy();
    });

    it('should initialize tile visual dimensions on init', () => {
        createComponent();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'screenShot');

        component.ngOnInit();
        fixture.detectChanges();

        subject.next();

        expect(component.tileVisualHeight).toBe(`${BOARD_VISUAL_HEIGHT} / ${mockBoardService.height}`);
        expect(component.tileVisualWidth).toBe(`${BOARD_VISUAL_WIDTH} / ${mockBoardService.width}`);
        expect(component['screenShot']).toHaveBeenCalled();
    });

    it('should return an array of the given size', () => {
        createComponent();
        const sizeArray = component.getSizeArray(TEST_ARRAY_SIZE);
        expect(sizeArray.length).toBe(TEST_ARRAY_SIZE);
    });

    it('should navigate to /admin-page if game-info is not in sessionStorage', () => {
        createComponent();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'handlePreLoad');
        expect(mockRouter.navigate).toHaveBeenCalledWith([ADMIN_URL]);
    });

    describe('handlingService initialization', () => {
        it('should use PaintingToolService when URL is /edit', () => {
            Object.defineProperty(mockRouter, 'url', { get: () => EDIT_URL });
            createComponent();
            const clickEvent: TileClickEvent = { coords: { x: 0, y: 0 }, button: 0, type: 0 };

            component.handleClick(clickEvent);

            expect(mockPaintingToolService.handleTileAction).toHaveBeenCalledWith(clickEvent);
            expect(mockGameplayManagerService.handleTileAction).not.toHaveBeenCalled();
        });

        it('should use GameplayManagerService when URL is /game', () => {
            Object.defineProperty(mockRouter, 'url', { get: () => GAME_URL });
            createComponent();
            const clickEvent: TileClickEvent = { coords: { x: 0, y: 0 }, button: 0, type: 0 };

            component.handleClick(clickEvent);

            expect(mockGameplayManagerService.handleTileAction).toHaveBeenCalledWith(clickEvent);
            expect(mockPaintingToolService.handleTileAction).not.toHaveBeenCalled();
        });
    });

    it('should prevent default event behavior', () => {
        createComponent();
        const event = new MouseEvent('click');
        spyOn(event, 'preventDefault');
        component.preventDefault(event);
        expect(event.preventDefault).toHaveBeenCalled();
    });

    describe('sessionStorage handling', () => {
        it('should load game info when sessionStorage has game-info', () => {
            const mockGameInfo = { id: '123', name: 'Test Game' } as Partial<GameInfo> as GameInfo;
            sessionStorage.getItem = jasmine.createSpy().and.returnValue(JSON.stringify(mockGameInfo));

            createComponent();

            expect(mockBoardService.loadGameInfo).toHaveBeenCalledWith(mockGameInfo);
            expect(mockRouter.navigate).not.toHaveBeenCalledWith([ADMIN_URL]);
        });
    });

    // describe('screenshot functionality', () => {
    //     it('should handle screenshot process', async () => {
    //         createComponent();

    //         mockBoardService.uploadImage.and.returnValue(new BehaviorSubject<HttpResponse<void>>(undefined));

    //         // Expose and call the private method for testing
    //         // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //         (component as any).screenShot();

    //         expect(mockBoardService.uploadImage).toHaveBeenCalled();
    //     });

    //     it('should not call html2canvas if captureElement is not defined', () => {
    //         createComponent();
    //         component.captureElement = undefined as unknown as ElementRef;

    //         // Expose and call the private method for testing
    //         // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //         (component as any).screenShot();

    //         expect(html2canvas.call).not.toHaveBeenCalled();
    //     });
    // });

    it('should unsubscribe from screenshot subscription on destroy', () => {
        createComponent();
        const unsubscribeSpy = spyOn(component['screenshotSubscription'], 'unsubscribe');

        component.ngOnDestroy();

        expect(unsubscribeSpy).toHaveBeenCalled();
    });
});
