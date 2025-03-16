import { ElementRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { ClickEventService } from '@app/services/click-event/click-event.service';
import { ImageService } from '@app/services/image/image.service';
import { ClickType, ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE, ItemType, MouseButton, TileType } from '@common/constants';
import { of } from 'rxjs';
import { BoardTileComponent } from './board-tile.component';

describe('BoardTileComponent', () => {
    let component: BoardTileComponent;
    let fixture: ComponentFixture<BoardTileComponent>;
    let mockImageService: jasmine.SpyObj<ImageService>;
    let mockClickEventService: jasmine.SpyObj<ClickEventService>;
    let mockClickEvent: TileClickEvent;

    const DRAG_IMAGE_OFFSET = 20;

    beforeEach(async () => {
        mockImageService = jasmine.createSpyObj('ImageService', ['getTileImage', 'getItemImage', 'getAvatarImage']);
        mockClickEventService = jasmine.createSpyObj('ClickEventService', ['generateClickEvent']);
        mockClickEventService.pressedMouseButton = MouseButton.NONE;

        mockClickEvent = {
            coords: { x: 1, y: 1 },
            button: MouseButton.LEFT,
            type: ClickType.DOWN,
        };

        await TestBed.configureTestingModule({
            imports: [BoardTileComponent],
            providers: [
                { provide: ImageService, useValue: mockImageService },
                { provide: ClickEventService, useValue: mockClickEventService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(BoardTileComponent);
        component = fixture.componentInstance;
        mockImageService = TestBed.inject(ImageService) as jasmine.SpyObj<ImageService>;
        mockClickEventService = TestBed.inject(ClickEventService) as jasmine.SpyObj<ClickEventService>;

        component.tile$ = of({
            boardTile: { type: TileType.BASE, item: ItemType.NONE },
            isHighlighted: false,
            isPath: false,
        });
        component.x = 0;
        component.y = 0;
        component.tileVisualSize = ['100px', '100px'];

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should update tile type and item on init', () => {
        mockImageService.getTileImage.and.returnValue('tileImage');
        mockImageService.getItemImage.and.returnValue('itemImage');

        component.ngOnInit();

        expect(mockImageService.getTileImage).toHaveBeenCalledWith(TileType.BASE);
        expect(mockImageService.getItemImage).toHaveBeenCalledWith(ItemType.NONE);
        expect(component.tileImage).toBe('tileImage');
        expect(component.itemImage).toBe('itemImage');
    });

    it('should update tile type', () => {
        mockImageService.getTileImage.and.returnValue('tileImage');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'updateType').and.callThrough();
        component['updateType'](TileType.BASE);
        expect(mockImageService.getTileImage).toHaveBeenCalledWith(TileType.BASE);
        expect(component.tileImage).toBe('tileImage');
    });

    it('should update item', () => {
        mockImageService.getItemImage.and.returnValue('itemImage');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'updateItem').and.callThrough();
        component['updateItem'](ItemType.NONE);
        expect(mockImageService.getItemImage).toHaveBeenCalledWith(ItemType.NONE);
        expect(component.itemImage).toBe('itemImage');
    });

    it('should update avatar', () => {
        mockImageService.getAvatarImage.and.returnValue('avatarImage');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'updateAvatar').and.callThrough();
        component['updateAvatar'](1);
        expect(mockImageService.getAvatarImage).toHaveBeenCalledWith(1);
        expect(component.avatarImage).toBe('avatarImage');
    });

    it('should clear avatar image when no avatar provided', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'updateAvatar').and.callThrough();
        component['updateAvatar'](undefined);
        expect(component.avatarImage).toBe('');
    });

    it('should update isHighlighted', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'updateIsHighlighted').and.callThrough();
        component['updateIsHighlighted'](true);
        expect(component.isHighlighted).toBeTrue();
    });

    it('should update isPath', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'updateIsPath').and.callThrough();
        component['updateIsPath'](true);
        expect(component.isPath).toBeTrue();
    });

    it('should emit click event on mouse down', () => {
        mockClickEventService.generateClickEvent.and.returnValue(mockClickEvent);

        spyOn(component.clickEvent, 'emit');
        const event = new MouseEvent('mousedown', { button: MouseButton.LEFT });
        component.onMouseDown(event);
        expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.DOWN }));
    });

    it('should not emit click event on mouse down if target is image and button is not right', () => {
        spyOn(component.clickEvent, 'emit');
        const event = new MouseEvent('mousedown', { button: MouseButton.LEFT });
        Object.defineProperty(event, 'target', { value: document.createElement('img') });
        component.onMouseDown(event);
        expect(component.clickEvent.emit).not.toHaveBeenCalled();
    });

    // it('should emit swipe event on mouse enter if mouse button is pressed', () => {
    //     clickEvent.type = ClickType.ENTER;
    //     clickEventService.generateClickEvent.and.returnValue(clickEvent);

    //     spyOn(component.clickEvent, 'emit');
    //     clickEventService.pressedMouseButton = MouseButton.LEFT;
    //     component.onMouseEnter();
    //     expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.ENTER }));
    // });

    it('should not emit swipe event on mouse enter if no mouse button is pressed', () => {
        spyOn(component.clickEvent, 'emit');
        mockClickEventService.pressedMouseButton = MouseButton.NONE;
        component.onMouseEnter();
        expect(component.clickEvent.emit).not.toHaveBeenCalled();
    });

    it('should set hover properties on mouse enter', () => {
        component.currentItem = ItemType.FLAG;
        component.onMouseEnter();
        expect(component.hoveredItemId).toBe(ItemType.FLAG);
        expect(component.itemDescription).toBe(ITEM_TYPE_DESCRIPTIONS[ItemType.FLAG]);
        expect(component.itemTitle).toBe(ITEM_TYPE_TITLE[ItemType.FLAG]);
    });

    it('should emit click event on mouse up', () => {
        mockClickEvent.type = ClickType.UP;
        mockClickEventService.generateClickEvent.and.returnValue(mockClickEvent);

        spyOn(component.clickEvent, 'emit');
        component.onMouseUp();
        expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.UP }));
    });

    it('should prevent default on drag over', () => {
        const event = new DragEvent('dragover');
        spyOn(event, 'preventDefault');
        component.onDragOver(event);
        expect(event.preventDefault).toHaveBeenCalled();
        expect(component.isBeingDragged).toBeTrue();
    });

    it('should emit drop event on drop', () => {
        mockClickEvent.type = ClickType.DROP;
        mockClickEventService.generateClickEvent.and.returnValue(mockClickEvent);

        spyOn(component.clickEvent, 'emit');
        const event = new DragEvent('drop');
        spyOn(event, 'preventDefault');
        component.onDrop(event);
        expect(event.preventDefault).toHaveBeenCalled();
        expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.DROP }));
        expect(component.isBeingDragged).toBeFalse();
    });

    it('should emit drag event on drag start with dataTransfer', () => {
        mockClickEvent.type = ClickType.DRAG;
        mockClickEventService.generateClickEvent.and.returnValue(mockClickEvent);
        spyOn(component.clickEvent, 'emit');
        const event = new DragEvent('dragstart');
        component.itemImageElem = { nativeElement: document.createElement('img') } as ElementRef<HTMLImageElement>;
        Object.defineProperty(event, 'dataTransfer', { value: { setDragImage: jasmine.createSpy() } });
        component.onDragStart(event);
        if (event.dataTransfer) {
            expect(event.dataTransfer.setDragImage).toHaveBeenCalledWith(component.itemImageElem.nativeElement, DRAG_IMAGE_OFFSET, DRAG_IMAGE_OFFSET);
        }
        expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.DRAG }));
    });

    it('should not emit drag event on drag start without dataTransfer', () => {
        spyOn(component.clickEvent, 'emit');
        const event = new DragEvent('dragstart');
        component.itemImageElem = { nativeElement: document.createElement('img') } as ElementRef<HTMLImageElement>;
        component.onDragStart(event);
        expect(component.clickEvent.emit).not.toHaveBeenCalled();
    });

    it('should emit drag end event on drag end', () => {
        mockClickEvent.type = ClickType.DRAGEND;
        mockClickEventService.generateClickEvent.and.returnValue(mockClickEvent);
        spyOn(component.clickEvent, 'emit');
        component.onDragEnd();
        expect(component.clickEvent.emit).toHaveBeenCalledWith(jasmine.objectContaining({ type: ClickType.DRAGEND }));
    });

    it('should clear hovered item and descriptions on mouse leave', () => {
        component.hoveredItemId = ItemType.FLAG;
        component.itemDescription = 'Test description';
        component.itemTitle = 'Test title';
        component.onMouseLeave();
        expect(component.hoveredItemId).toBeNull();
        expect(component.itemDescription).toBe('');
        expect(component.itemTitle).toBe('');
    });
});
