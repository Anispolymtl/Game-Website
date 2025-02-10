// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { Router } from '@angular/router';
// import { TileClickEvent } from '@app/interfaces/tile-click-event';
// import { BoardService } from '@app/services/board-service/board.service';
// import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
// import { BOARD_VISUAL_HEIGHT, BOARD_VISUAL_WIDTH } from '@common/constants';
// import { BoardComponent } from './board.component';

// describe('BoardComponent', () => {
//     let component: BoardComponent;
//     let fixture: ComponentFixture<BoardComponent>;
//     let boardService: jasmine.SpyObj<BoardService>;
//     let paintingToolService: jasmine.SpyObj<PaintingToolService>;

//     beforeEach(async () => {
//         const boardServiceSpy = jasmine.createSpyObj('BoardService', [], { height: 10, width: 10 });
//         const paintingToolServiceSpy = jasmine.createSpyObj('PaintingToolService', ['handleTileAction']);
//         const routerSpy = jasmine.createSpyObj('Router', ['url'], { url: '/edit' });

//         await TestBed.configureTestingModule({
//             imports: [BoardComponent], // Déplacez BoardComponent ici
//             providers: [
//                 { provide: BoardService, useValue: boardServiceSpy },
//                 { provide: PaintingToolService, useValue: paintingToolServiceSpy },
//                 { provide: Router, useValue: routerSpy },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(BoardComponent);
//         component = fixture.componentInstance;
//         boardService = TestBed.inject(BoardService) as jasmine.SpyObj<BoardService>;
//         paintingToolService = TestBed.inject(PaintingToolService) as jasmine.SpyObj<PaintingToolService>;

//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should initialize tile visual dimensions on init', () => {
//         component.ngOnInit();
//         expect(component.tileVisualHeight).toBe(`${BOARD_VISUAL_HEIGHT} / ${boardService.height}`);
//         expect(component.tileVisualWidth).toBe(`${BOARD_VISUAL_WIDTH} / ${boardService.width}`);
//     });

//     it('should return an array of the given size', () => {
//         const size = 5;
//         const sizeArray = component.getSizeArray(size);
//         expect(sizeArray.length).toBe(size);
//     });

//     it('should handle tile click event', () => {
//         const clickEvent: TileClickEvent = { coords: { x: 0, y: 0 }, button: 0, type: 0 };
//         component.handleClick(clickEvent);
//         expect(paintingToolService.handleTileAction).toHaveBeenCalledWith(clickEvent);
//     });

//     it('should prevent default event behavior', () => {
//         const event = new MouseEvent('click');
//         spyOn(event, 'preventDefault');
//         component.preventDefault(event);
//         expect(event.preventDefault).toHaveBeenCalled();
//     });
// });
