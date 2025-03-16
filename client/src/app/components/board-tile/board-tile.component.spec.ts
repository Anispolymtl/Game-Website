import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageService } from '@app/services/image/image.service';
import { ItemType, TileType } from '@common/constants';
import { of } from 'rxjs';
import { BoardTileComponent } from './board-tile.component';

describe('BoardTileComponent', () => {
    let component: BoardTileComponent;
    let fixture: ComponentFixture<BoardTileComponent>;
    // let imageService: jasmine.SpyObj<ImageService>;
    // let clickEventService: jasmine.SpyObj<ClickEventService>;
    // let clickEvent: TileClickEvent;

    // const DRAG_IMAGE_OFFSET = 20;

    beforeEach(async () => {
        const imageServiceSpy = jasmine.createSpyObj('ImageService', ['getTileImage', 'getItemImage']);
        // const clickEventServiceSpy = jasmine.createSpyObj('ClickEventService', ['generateClickEvent']);

        // clickEvent = {
        //     coords: { x: 1, y: 1 },
        //     button: MouseButton.LEFT,
        //     type: ClickType.DOWN,
        // };

        await TestBed.configureTestingModule({
            imports: [BoardTileComponent],
            providers: [
                { provide: ImageService, useValue: imageServiceSpy },
                // { provide: ClickEventService, useValue: clickEventServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(BoardTileComponent);
        component = fixture.componentInstance;
        // imageService = TestBed.inject(ImageService) as jasmine.SpyObj<ImageService>;
        // clickEventService = TestBed.inject(ClickEventService) as jasmine.SpyObj<ClickEventService>;

        component.tile$ = of({ boardTile: { type: TileType.BASE, item: ItemType.NONE }, isHighlighted: false, isPath: false, isAction: false });
        component.x = 0;
        component.y = 0;
        component.tileVisualSize = ['100px', '100px'];

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    // it('should update tile type and item on init', () => {
    //     imageService.getTileImage.and.returnValue('tileImage');
    //     imageService.getItemImage.and.returnValue('itemImage');

    //     component.ngOnInit();

    //     expect(imageService.getTileImage).toHaveBeenCalledWith(TileType.BASE);
    //     expect(imageService.getItemImage).toHaveBeenCalledWith(ItemType.NONE);
    //     expect(component.tileImage).toBe('tileImage');
    //     expect(component.itemImage).toBe('itemImage');
    // });

    // it('should update tile type', () => {
    //     imageService.getTileImage.and.returnValue('tileImage');
    //     // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //     spyOn<any>(component, 'updateType').and.callThrough();
    //     component['updateType'](TileType.BASE);
    //     expect(imageService.getTileImage).toHaveBeenCalledWith(TileType.BASE);
    //     expect(component.tileImage).toBe('tileImage');
    // });

    // it('should update item', () => {
    //     imageService.getItemImage.and.returnValue('itemImage');
    //     // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //     spyOn<any>(component, 'updateItem').and.callThrough();
    //     component['updateItem'](ItemType.NONE);
    //     expect(imageService.getItemImage).toHaveBeenCalledWith(ItemType.NONE);
    //     expect(component.itemImage).toBe('itemImage');
    // });

    // it('should emit click event on mouse down', () => {
    //     clickEventService.generateClickEvent.and.returnValue(clickEvent);

    //     spyOn(component.clickEvent, 'emit');
    //     const event = new MouseEvent('mousedown', { button: MouseButton.LEFT });
    //     component.onMouseDown(event);
    //     expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.DOWN }));
    // });

    // it('should not emit click event on mouse down if target is image and button is not right', () => {
    //     spyOn(component.clickEvent, 'emit');
    //     const event = new MouseEvent('mousedown', { button: MouseButton.LEFT });
    //     Object.defineProperty(event, 'target', { value: document.createElement('img') });
    //     component.onMouseDown(event);
    //     expect(component.clickEvent.emit).not.toHaveBeenCalled();
    // });

    // it('should emit swipe event on mouse enter if mouse button is pressed', () => {
    //     clickEvent.type = ClickType.ENTER;
    //     clickEventService.generateClickEvent.and.returnValue(clickEvent);

    //     spyOn(component.clickEvent, 'emit');
    //     clickEventService.pressedMouseButton = MouseButton.LEFT;
    //     component.onMouseEnter();
    //     expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.ENTER }));
    // });

    // it('should not emit swipe event on mouse enter if no mouse button is pressed', () => {
    //     spyOn(component.clickEvent, 'emit');
    //     clickEventService.pressedMouseButton = MouseButton.NONE;
    //     component.onMouseEnter();
    //     expect(component.clickEvent.emit).not.toHaveBeenCalled();
    // });

    // it('should emit click event on mouse up', () => {
    //     clickEvent.type = ClickType.UP;
    //     clickEventService.generateClickEvent.and.returnValue(clickEvent);

    //     spyOn(component.clickEvent, 'emit');
    //     component.onMouseUp();
    //     expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.UP }));
    // });

    // it('should prevent default on drag over', () => {
    //     const event = new DragEvent('dragover');
    //     spyOn(event, 'preventDefault');
    //     component.onDragOver(event);
    //     expect(event.preventDefault).toHaveBeenCalled();
    //     expect(component.isBeingDragged).toBeTrue();
    // });

    // it('should emit drop event on drop', () => {
    //     clickEvent.type = ClickType.DROP;
    //     clickEventService.generateClickEvent.and.returnValue(clickEvent);

    //     spyOn(component.clickEvent, 'emit');
    //     const event = new DragEvent('drop');
    //     spyOn(event, 'preventDefault');
    //     component.onDrop(event);
    //     expect(event.preventDefault).toHaveBeenCalled();
    //     expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.DROP }));
    //     expect(component.isBeingDragged).toBeFalse();
    // });

    // it('should emit drag event on drag start with dataTransfer', () => {
    //     clickEvent.type = ClickType.DRAG;
    //     clickEventService.generateClickEvent.and.returnValue(clickEvent);
    //     spyOn(component.clickEvent, 'emit');
    //     const event = new DragEvent('dragstart');
    //     spyOn(event, 'preventDefault');
    //     component.itemImageElem = { nativeElement: document.createElement('img') } as ElementRef<HTMLImageElement>;
    //     Object.defineProperty(event, 'dataTransfer', { value: { setDragImage: jasmine.createSpy() } });
    //     component.onDragStart(event);
    //     if (event.dataTransfer) {
    //         expect(event.dataTransfer.setDragImage).toHaveBeenCalledWith(component.itemImageElem.nativeElement, DRAG_IMAGE_OFFSET, DRAG_IMAGE_OFFSET);
    //     }
    //     expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.DRAG }));
    // });

    // it('should not emit drag event on drag start without dataTransfer', () => {
    //     spyOn(component.clickEvent, 'emit');
    //     const event = new DragEvent('dragstart');
    //     spyOn(event, 'preventDefault');
    //     component.itemImageElem = { nativeElement: document.createElement('img') } as ElementRef<HTMLImageElement>;
    //     component.onDragStart(event);
    //     expect(component.clickEvent.emit).not.toHaveBeenCalled();
    // });

    // it('should emit drag end event on drag end', () => {
    //     clickEvent.type = ClickType.DRAGEND;
    //     clickEventService.generateClickEvent.and.returnValue(clickEvent);
    //     spyOn(component.clickEvent, 'emit');
    //     component.onDragEnd();
    //     expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.DRAGEND }));
    // });

    // it('should clear hovered item and descriptions on mouse leave', () => {
    //     component.hoveredItemId = ItemType.FLAG;
    //     component.itemDescription = 'Test description';
    //     component.itemTitle = 'Test title';
    //     component.onMouseLeave();
    //     expect(component.hoveredItemId).toBeNull();
    //     expect(component.itemDescription).toBe('');
    //     expect(component.itemTitle).toBe('');
    // });
});
