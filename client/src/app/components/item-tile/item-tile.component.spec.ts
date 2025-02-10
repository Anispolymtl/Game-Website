// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { BoardService } from '@app/services/board-service/board.service';
// import { ImageService } from '@app/services/image-service/image.service';
// import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
// import { ITEM_TILE_HEIGHT, ITEM_TILE_WIDTH, ItemType } from '@common/constants';
// import { BehaviorSubject } from 'rxjs';
// import { ItemTileComponent } from './item-tile.component';

// describe('ItemTileComponent', () => {
//     let component: ItemTileComponent;
//     let fixture: ComponentFixture<ItemTileComponent>;
//     let mockBoardService: jasmine.SpyObj<BoardService>;
//     let mockImageService: jasmine.SpyObj<ImageService>;
//     let mockPaintingService: jasmine.SpyObj<PaintingToolService>;

//     const mockCapState = new BehaviorSubject<boolean>(false);
//     const mockCountState = new BehaviorSubject<number>(0);

//     beforeEach(async () => {
//         mockBoardService = jasmine.createSpyObj('BoardService', ['getItemObservable', 'getItemCountObservable']);
//         mockImageService = jasmine.createSpyObj('ImageService', ['getItemImage']);
//         mockPaintingService = jasmine.createSpyObj('PaintingToolService', ['returnItem'], {
//             selectedItem: ItemType.NONE,
//         });

//         mockBoardService.getItemObservable.and.returnValue(mockCapState);
//         mockBoardService.getItemCountObservable.and.returnValue(mockCountState);
//         mockImageService.getItemImage.and.returnValue('mock-image-path');

//         await TestBed.configureTestingModule({
//             imports: [ItemTileComponent],
//             providers: [
//                 { provide: BoardService, useValue: mockBoardService },
//                 { provide: ImageService, useValue: mockImageService },
//                 { provide: PaintingToolService, useValue: mockPaintingService },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(ItemTileComponent);
//         component = fixture.componentInstance;
//         component.type = ItemType.NONE;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should initialize with correct dimensions', () => {
//         expect(component.tileHeight).toBe(ITEM_TILE_HEIGHT);
//         expect(component.tileWidth).toBe(ITEM_TILE_WIDTH);
//     });

//     it('should set up observables and image on init', () => {
//         component.ngOnInit();

//         expect(mockImageService.getItemImage).toHaveBeenCalledWith(component.type);
//         expect(mockBoardService.getItemObservable).toHaveBeenCalledWith(component.type);
//         expect(mockBoardService.getItemCountObservable).toHaveBeenCalledWith(component.type);
//     });

//     it('should update isInactive when cap observable emits', () => {
//         component.ngOnInit();
//         mockCapState.next(true);

//         expect(component.isInactive).toBeTrue();
//     });

//     it('should update count when count observable emits', () => {
//         const NEW_COUNT = 5;
//         component.ngOnInit();
//         mockCountState.next(NEW_COUNT);

//         expect(component.count()).toBe(NEW_COUNT);
//     });

//     describe('drag and drop functionality', () => {
//         let mockDragEvent: DragEvent;

//         beforeEach(() => {
//             mockDragEvent = new DragEvent('drag');
//             Object.defineProperty(mockDragEvent, 'dataTransfer', {
//                 value: jasmine.createSpyObj('DataTransfer', ['setDragImage']),
//             });
//         });

//         it('should prevent drag start when inactive', () => {
//             component.isInactive = true;
//             const preventDefaultSpy = spyOn(mockDragEvent, 'preventDefault');

//             component.onDragStart(mockDragEvent);

//             expect(preventDefaultSpy).toHaveBeenCalled();
//         });

//         it('should set selected item on drag start when active', () => {
//             component.isInactive = false;

//             component.onDragStart(mockDragEvent);

//             expect(component.paintingService.selectedItem).toBe(component.type);
//         });

//         it('should reset selected item on drag end', () => {
//             component.onDragEnd();

//             expect(component.paintingService.selectedItem).toBe(ItemType.NONE);
//         });

//         it('should prevent default on drag over', () => {
//             const preventDefaultSpy = spyOn(mockDragEvent, 'preventDefault');

//             component.onDragOver(mockDragEvent);

//             expect(preventDefaultSpy).toHaveBeenCalled();
//         });

//         it('should handle drop correctly', () => {
//             const preventDefaultSpy = spyOn(mockDragEvent, 'preventDefault');

//             component.onDrop(mockDragEvent);

//             expect(preventDefaultSpy).toHaveBeenCalled();
//             expect(mockPaintingService.returnItem).toHaveBeenCalledWith(component.type);
//         });
//     });
// });
