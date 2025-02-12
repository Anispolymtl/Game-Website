import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { BoardService } from '@app/services/board/board.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { BOARD_VISUAL_HEIGHT, BOARD_VISUAL_WIDTH } from '@common/constants';
import { BoardComponent } from './board.component';
import { BehaviorSubject } from 'rxjs';
import html2canvas from 'html2canvas';
import { ElementRef } from '@angular/core';

describe('BoardComponent', () => {
    let component: BoardComponent;
    let fixture: ComponentFixture<BoardComponent>;
    let boardService: jasmine.SpyObj<BoardService>;
    let paintingToolService: jasmine.SpyObj<PaintingToolService>;
    let routerSpy: jasmine.SpyObj<Router>;
    let subject: BehaviorSubject<void>;

    beforeEach(async () => {
        boardService = jasmine.createSpyObj('BoardService', ['getScreenshotObservable', 'loadBoard', 'uploadImage'], { height: 10, width: 10 });
        paintingToolService = jasmine.createSpyObj('PaintingToolService', ['handleTileAction']);
        routerSpy = jasmine.createSpyObj('Router', ['url', 'navigate'], { url: '/edit' });

        subject = new BehaviorSubject<void>(undefined);
        boardService.getScreenshotObservable.and.returnValue(subject.asObservable());
        await TestBed.configureTestingModule({
            imports: [BoardComponent],
            providers: [
                { provide: BoardService, useValue: boardService },
                { provide: PaintingToolService, useValue: paintingToolService },
                { provide: Router, useValue: routerSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(BoardComponent);
        component = fixture.componentInstance;

        // Mock the captureElement
        component.captureElement = { nativeElement: document.createElement('div') } as ElementRef;

        // Mock html2canvas
        spyOn(html2canvas, 'call' as never).and.returnValue(
            Promise.resolve({
                toBlob: (callback: (blob: Blob | null) => void) => {
                    callback(new Blob([''], { type: 'image/png' }));
                },
            } as HTMLCanvasElement) as never
        );

        spyOn(sessionStorage, 'getItem').and.returnValue(null);
        Object.defineProperty(boardService, 'board', {
            get: jasmine.createSpy().and.throwError('Test error'),
        });

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize tile visual dimensions on init', () => {
        component.ngOnInit();
        expect(component.tileVisualHeight).toBe(`${BOARD_VISUAL_HEIGHT} / ${boardService.height}`);
        expect(component.tileVisualWidth).toBe(`${BOARD_VISUAL_WIDTH} / ${boardService.width}`);
        expect(component['screenShot']).toHaveBeenCalled();
    });

    it('should return an array of the given size', () => {
        const size = 5;
        const sizeArray = component.getSizeArray(size);
        expect(sizeArray.length).toBe(size);
    });

    it('should navigate to /admin-page if game-info is not in sessionStorage', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'handlePreLoad');
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin-page']);
    });

    it('should handle tile click event', () => {
        const clickEvent: TileClickEvent = { coords: { x: 0, y: 0 }, button: 0, type: 0 };
        component.handleClick(clickEvent);
        expect(paintingToolService.handleTileAction).toHaveBeenCalledWith(clickEvent);
    });

    it('should prevent default event behavior', () => {
        const event = new MouseEvent('click');
        spyOn(event, 'preventDefault');
        component.preventDefault(event);
        expect(event.preventDefault).toHaveBeenCalled();
    });

    // it('should call html2canvas and upload image when screenShot is called', async () => {
    //     await component.screenShot();
    //     expect(html2canvas).toHaveBeenCalledWith(component.captureElement.nativeElement);
    //     expect(boardService.uploadImage).toHaveBeenCalled();
    // });

    // it('should navigate to /admin-page after uploading image', async () => {
        
    //     expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin-page']);
    // });
});
