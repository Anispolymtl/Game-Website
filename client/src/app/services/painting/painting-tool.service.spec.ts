import { TestBed } from '@angular/core/testing';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { BoardHelperService } from '@app/services/board-helper/board-helper.service';

import { BoardService } from '@app/services/board/board.service';
import { ItemService } from '@app/services/item/item.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { ClickType, ItemType, MouseButton, TileType } from '@common/enums';
import { Coords } from '@common/interfaces';

describe('PaintingServiceService', () => {
    let service: PaintingToolService;
    let boardServiceMock: jasmine.SpyObj<BoardService>;
    let itemServiceMock: jasmine.SpyObj<ItemService>;
    let helperServiceMock: jasmine.SpyObj<BoardHelperService>;

    beforeEach(() => {
        boardServiceMock = jasmine.createSpyObj('BoardService', ['getTileType', 'updateTileType', 'getTileItem', 'updateIsPopup']);
        itemServiceMock = jasmine.createSpyObj('ItemService', ['updateTileItem', 'moveItem']);
        helperServiceMock = jasmine.createSpyObj('BoardHelperService', ['hasTileObject', 'isToolAndTileDoor']);
        TestBed.configureTestingModule({
            providers: [
                { provide: BoardService, useValue: boardServiceMock },
                { provide: ItemService, useValue: itemServiceMock },
                { provide: BoardHelperService, useValue: helperServiceMock },
            ],
        });
        service = TestBed.inject(PaintingToolService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('changeTool', () => {
        it('should change the tool type', (done) => {
            const newTool = TileType.WALL;
            service.changeTool(newTool);
            service.getToolObservable.subscribe((tool) => {
                expect(tool).toBe(newTool);
                done();
            });
        });
    });

    describe('handleTileAction', () => {
        it('should call handleObjectPlacement for drag events', () => {
            const event: TileClickEvent = { coords: { x: 1, y: 1 }, type: ClickType.DRAG, button: MouseButton.LEFT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'handleObjectPlacement');
            service.handleTileAction(event);
            expect(service['handleObjectPlacement']).toHaveBeenCalledWith(event);
        });

        it('should call handleDrawing for non-drag events', () => {
            const event: TileClickEvent = { coords: { x: 1, y: 1 }, type: ClickType.DOWN, button: MouseButton.LEFT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'handleDrawing');
            service.handleTileAction(event);
            expect(service['handleDrawing']).toHaveBeenCalledWith(event);
        });
    });

    describe('returnItem', () => {
        it('should update tile item to NONE if initDragCoords matches tile item', () => {
            const coords: Coords = { x: 3, y: 3 };
            service['_initDragCoords'] = coords;
            boardServiceMock.getTileItem.and.returnValue(service.selectedItem);
            service.returnItem(service.selectedItem);
            expect(itemServiceMock.updateTileItem).toHaveBeenCalledWith(coords, ItemType.NONE);
            expect(service['_initDragCoords']).toBeNull();
        });

        it('should not update tile item if initDragCoords does not match tile item', () => {
            const coords: Coords = { x: 3, y: 3 };
            service['_initDragCoords'] = coords;
            boardServiceMock.getTileItem.and.returnValue(ItemType.ATTRIBUTE1);
            service.returnItem(ItemType.NONE);
            expect(itemServiceMock.updateTileItem).not.toHaveBeenCalled();
        });
    });

    describe('handleObjectPlacement', () => {
        it('should call handleItemDrop on DROP event', () => {
            const event: TileClickEvent = { coords: { x: 2, y: 2 }, type: ClickType.DROP, button: MouseButton.LEFT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'handleItemDrop');
            service['handleObjectPlacement'](event);
            expect(service['handleItemDrop']).toHaveBeenCalledWith(event.coords);
        });
        it('should store coordinates when DRAG event occurs', () => {
            const dragEvent: TileClickEvent = { coords: { x: 5, y: 5 }, type: ClickType.DRAG, button: MouseButton.LEFT };
            service['handleObjectPlacement'](dragEvent);
            expect(service['_initDragCoords']).toEqual(dragEvent.coords);
        });

        it('should clear coordinates when DRAGEND event occurs', () => {
            service['_initDragCoords'] = { x: 5, y: 5 };
            const dragEndEvent: TileClickEvent = { coords: { x: 5, y: 5 }, type: ClickType.DRAGEND, button: MouseButton.LEFT };
            service['handleObjectPlacement'](dragEndEvent);
            expect(service['_initDragCoords']).toBeNull();
        });
    });

    describe('handleItemDrop', () => {
        it('should update tile item if no initDragCoords', () => {
            const coords: Coords = { x: 3, y: 3 };
            service['handleItemDrop'](coords);
            expect(itemServiceMock.updateTileItem).toHaveBeenCalledWith(coords, service.selectedItem);
        });
        it('should move the item and set initDragCoords to null if initDragCoords is set', () => {
            const coords: Coords = { x: 3, y: 3 };
            const initCoords: Coords = { x: 1, y: 1 };
            service['_initDragCoords'] = initCoords;
            service['handleItemDrop'](coords);
            expect(itemServiceMock.moveItem).toHaveBeenCalledWith(initCoords, coords);
            expect(service['_initDragCoords']).toBeNull();
        });
    });

    describe('handleDrawing', () => {
        it('should call handleMouseDown when clickEvent type is DOWN', () => {
            const clickEvent: TileClickEvent = { coords: { x: 1, y: 1 }, type: ClickType.DOWN, button: MouseButton.LEFT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'handleMouseDown');
            service['handleDrawing'](clickEvent);
            expect(service['handleMouseDown']).toHaveBeenCalledWith(clickEvent);
        });

        it('should call handleSwipe when clickEvent type is SWIPE', () => {
            const clickEvent: TileClickEvent = { coords: { x: 1, y: 1 }, type: ClickType.ENTER, button: MouseButton.LEFT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'handleSwipe');
            service['handleDrawing'](clickEvent);
            expect(service['handleSwipe']).toHaveBeenCalledWith(clickEvent);
        });

        it('should call handleMouseUp when clickEvent type is UP', () => {
            const clickEvent: TileClickEvent = { coords: { x: 1, y: 1 }, type: ClickType.UP, button: MouseButton.LEFT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'handleMouseUp');
            service['handleDrawing'](clickEvent);
            expect(service['handleMouseUp']).toHaveBeenCalled();
        });

        it('should update popup state to false when clickEvent type is LEAVE', () => {
            const leaveEvent: TileClickEvent = {
                coords: { x: 3, y: 4 },
                type: ClickType.LEAVE,
                button: MouseButton.LEFT,
            };

            service['handleDrawing'](leaveEvent);

            expect(boardServiceMock.updateIsPopup).toHaveBeenCalledWith(leaveEvent.coords, false);
        });
    });

    describe('handleMouseDown', () => {
        it('should call handleLeftDown when clickEvent button is LEFT', () => {
            const clickEvent: TileClickEvent = { coords: { x: 1, y: 1 }, type: ClickType.DOWN, button: MouseButton.LEFT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'handleLeftDown');
            service['handleMouseDown'](clickEvent);
            expect(service['handleLeftDown']).toHaveBeenCalledWith(clickEvent.coords);
        });

        it('should call handleRightDown when clickEvent button is RIGHT', () => {
            const clickEvent: TileClickEvent = { coords: { x: 2, y: 2 }, type: ClickType.DOWN, button: MouseButton.RIGHT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'handleRightDown');
            service['handleMouseDown'](clickEvent);
            expect(service['handleRightDown']).toHaveBeenCalledWith(clickEvent.coords);
        });
    });

    describe('handleLeftDown', () => {
        it('should reverse door state and set isSwipeEnable to false if tool is DOOR and tile is a door', () => {
            const coords: Coords = { x: 4, y: 4 };
            service.changeTool(TileType.DOOR);
            helperServiceMock.isToolAndTileDoor.and.returnValue(true);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'reverseDoorState');
            service['handleLeftDown'](coords);
            expect(service['reverseDoorState']).toHaveBeenCalledWith(coords);
            expect(service['_isSwipeEnabled']).toBeFalse();
        });
        it('should call updateTile and set _isSwipeEnabled to true when tool is not DOOR or tile is not a door', () => {
            const coords: Coords = { x: 2, y: 2 };
            const toolType = TileType.BASE;
            service['_tool$'].next(toolType);
            helperServiceMock.isToolAndTileDoor.and.returnValue(false);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'updateTile').and.callThrough();
            service['handleLeftDown'](coords);
            expect(service['updateTile']).toHaveBeenCalledWith(coords, toolType);
            expect(service['_isSwipeEnabled']).toBeTrue();
        });
    });

    describe('handleRightDown', () => {
        it('should remove tile object if it exists', () => {
            const coords: Coords = { x: 6, y: 6 };
            helperServiceMock.hasTileObject.and.returnValue(true);
            service['handleRightDown'](coords);
            expect(itemServiceMock.updateTileItem).toHaveBeenCalledWith(coords, ItemType.NONE);
            expect(service['_isSwipeEnabled']).toBeFalse();
        });

        it('should update tile to BASE if no object exists', () => {
            const coords: Coords = { x: 7, y: 7 };
            helperServiceMock.hasTileObject.and.returnValue(false);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'updateTileType');
            service['handleRightDown'](coords);
            expect(service['updateTileType']).toHaveBeenCalledWith(coords, TileType.BASE);
        });
    });

    describe('handleSwipe', () => {
        it('should return early if _isSwipeEnabled is false', () => {
            const event: TileClickEvent = { coords: { x: 5, y: 5 }, type: ClickType.ENTER, button: MouseButton.LEFT };
            service['_isSwipeEnabled'] = false;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'updateTile').and.callThrough();
            service['handleSwipe'](event);
            expect(service['updateTile']).not.toHaveBeenCalled();
        });
        it('should update tile type on left click and not affect _isSwipeEnabled', () => {
            const event: TileClickEvent = { coords: { x: 5, y: 5 }, type: ClickType.ENTER, button: MouseButton.LEFT };
            const initialSwipeState = service['_isSwipeEnabled'];
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'updateTileType').and.callThrough();
            service['handleSwipe'](event);
            expect(service['updateTileType']).toHaveBeenCalledWith(event.coords, service['_tool$'].value);
            expect(service['_isSwipeEnabled']).toBe(initialSwipeState);
        });
        it('should update tile type to BASE on right click', () => {
            const event: TileClickEvent = { coords: { x: 5, y: 5 }, type: ClickType.ENTER, button: MouseButton.RIGHT };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'updateTileType').and.callThrough();
            service['handleSwipe'](event);
            expect(service['updateTileType']).toHaveBeenCalledWith(event.coords, TileType.BASE);
        });
    });
    describe('handleMouseUp', () => {
        it('should set _isSwipeEnabled to true', () => {
            service['_isSwipeEnabled'] = false;
            service['handleMouseUp']();
            expect(service['_isSwipeEnabled']).toBeTrue();
        });
    });
    describe('updateTileType', () => {
        it('shoud call updateTileItem if the terrain tiles does not include the type and the item is not none', () => {
            const coords: Coords = { x: 6, y: 6 };
            boardServiceMock.getTileItem.and.returnValue(ItemType.ATTRIBUTE1);
            service['updateTileType'](coords, TileType.DOOR);
            expect(itemServiceMock['updateTileItem']).toHaveBeenCalledWith(coords, ItemType.NONE);
        });
    });
    describe('reverseDoorState', () => {
        it('should call updateTileType with the coords and the newDoorState OPENED_DOOR', () => {
            const coords: Coords = { x: 6, y: 6 };
            boardServiceMock.getTileType.and.returnValue(TileType.DOOR);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'updateTileType');
            service['reverseDoorState'](coords);
            expect(service['updateTileType']).toHaveBeenCalledWith(coords, TileType.OPENED_DOOR);
        });
        it('should call updateTileType with the coords and the newDoorState DOOR', () => {
            const coords: Coords = { x: 6, y: 6 };
            boardServiceMock.getTileType.and.returnValue(TileType.OPENED_DOOR);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(service, 'updateTileType');
            service['reverseDoorState'](coords);
            expect(service['updateTileType']).toHaveBeenCalledWith(coords, TileType.DOOR);
        });
    });
});
