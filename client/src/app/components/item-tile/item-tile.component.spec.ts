import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageService } from '@app/services/image/image.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { ITEM_TILE_HEIGHT, ITEM_TILE_WIDTH, ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE } from '@common/constants';
import { ItemType } from '@common/enums';
import { BehaviorSubject } from 'rxjs';
import { ItemTileComponent } from './item-tile.component';

describe('ItemTileComponent', () => {
    let component: ItemTileComponent;
    let fixture: ComponentFixture<ItemTileComponent>;
    let mockItemStateService: jasmine.SpyObj<ItemStateService>;
    let mockImageService: jasmine.SpyObj<ImageService>;
    let mockPaintingService: jasmine.SpyObj<PaintingToolService>;

    const mockCapState = new BehaviorSubject<boolean>(false);
    const mockCountState = new BehaviorSubject<number>(0);

    beforeEach(async () => {
        mockItemStateService = jasmine.createSpyObj('ItemStateService', ['getItemObservable', 'getItemCountObservable']);
        mockImageService = jasmine.createSpyObj('ImageService', ['getItemImage']);
        mockPaintingService = jasmine.createSpyObj('PaintingToolService', ['returnItem'], {
            selectedItem: ItemType.NONE,
        });

        mockItemStateService.getItemObservable.and.returnValue(mockCapState);
        mockItemStateService.getItemCountObservable.and.returnValue(mockCountState);
        mockImageService.getItemImage.and.returnValue('mock-image-path');

        await TestBed.configureTestingModule({
            imports: [ItemTileComponent],
            providers: [
                { provide: ImageService, useValue: mockImageService },
                { provide: PaintingToolService, useValue: mockPaintingService },
                { provide: ItemStateService, useValue: mockItemStateService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(ItemTileComponent);
        component = fixture.componentInstance;
        component.type = ItemType.NONE;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize with correct dimensions', () => {
        expect(component.tileHeight).toBe(ITEM_TILE_HEIGHT);
        expect(component.tileWidth).toBe(ITEM_TILE_WIDTH);
    });

    it('should set up observables and image on init', () => {
        component.ngOnInit();

        expect(mockItemStateService.getItemObservable).toHaveBeenCalledWith(component.type);
        expect(mockItemStateService.getItemCountObservable).toHaveBeenCalledWith(component.type);
    });

    it('should unsubscribe from subscriptions on destroy', () => {
        component.ngOnInit();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const capSpy = spyOn((component as any).capSubscription, 'unsubscribe');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const countSpy = spyOn((component as any).countSubscription, 'unsubscribe');

        component.ngOnDestroy();

        expect(capSpy).toHaveBeenCalled();
        expect(countSpy).toHaveBeenCalled();
    });

    it('should update isInactive when cap observable emits', () => {
        component.ngOnInit();
        mockCapState.next(true);

        expect(component.isInactive).toBeTrue();
    });

    it('should update count when count observable emits', () => {
        const NEW_COUNT = 5;
        component.ngOnInit();
        mockCountState.next(NEW_COUNT);

        expect(component.count()).toBe(NEW_COUNT);
    });

    describe('hover functionality', () => {
        it('should update hovered item details on hover', () => {
            const mockItem = 1;
            component.type = ItemType.FLAG;
            component.onHover(mockItem);

            expect(component.hoveredItemId).toBe(mockItem);
            expect(component.itemDescription).toBe(ITEM_TYPE_DESCRIPTIONS[ItemType.FLAG]);
            expect(component.itemTitle).toBe(ITEM_TYPE_TITLE[ItemType.FLAG]);
        });

        it('should clear hovered item details on leave', () => {
            component.onLeave();

            expect(component.hoveredItemId).toBeNull();
            expect(component.itemDescription).toBe('');
            expect(component.itemTitle).toBe('');
        });
    });

    describe('drag and drop functionality', () => {
        let mockDragEvent: DragEvent;

        beforeEach(() => {
            mockDragEvent = new DragEvent('drag');
            Object.defineProperty(mockDragEvent, 'dataTransfer', {
                value: jasmine.createSpyObj('DataTransfer', ['setDragImage']),
            });
        });

        it('should prevent drag start when inactive', () => {
            component.isInactive = true;
            const preventDefaultSpy = spyOn(mockDragEvent, 'preventDefault');

            component.onDragStart(mockDragEvent);

            expect(preventDefaultSpy).toHaveBeenCalled();
        });

        it('should set selected item on drag start when active', () => {
            component.isInactive = false;

            component.onDragStart(mockDragEvent);

            expect(mockPaintingService.selectedItem).toBe(component.type);
        });

        it('should reset selected item on drag end', () => {
            component.onDragEnd();

            expect(mockPaintingService.selectedItem).toBe(ItemType.NONE);
        });

        it('should prevent default on drag over', () => {
            const preventDefaultSpy = spyOn(mockDragEvent, 'preventDefault');

            component.onDragOver(mockDragEvent);

            expect(preventDefaultSpy).toHaveBeenCalled();
        });

        it('should handle drop correctly', () => {
            const preventDefaultSpy = spyOn(mockDragEvent, 'preventDefault');

            component.onDrop(mockDragEvent);

            expect(preventDefaultSpy).toHaveBeenCalled();
            expect(mockPaintingService.returnItem).toHaveBeenCalledWith(component.type);
        });
    });
});
