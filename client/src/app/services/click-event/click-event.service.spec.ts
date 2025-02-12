import { TestBed } from '@angular/core/testing';
import { ClickEventService } from './click-event.service';
import { MouseButton, ClickType } from '@common/constants';
import { Coords } from '@common/interfaces';
import { TileClickEvent } from '@app/interfaces/tile-click-event';

describe('ClickEventService', () => {
    let service: ClickEventService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(ClickEventService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should have the initial pressedMouseButton set to MouseButton.NONE', () => {
        expect(service.pressedMouseButton).toBe(MouseButton.NONE);
    });

    it('should generate a click event with correct properties', () => {
        const mockCoords: Coords = { x: 10, y: 20 };
        const clickType: ClickType = ClickType.UP;
        service.pressedMouseButton = MouseButton.LEFT;
        const generatedEvent: TileClickEvent = service.generateClickEvent(clickType, mockCoords);
        expect(generatedEvent.coords).toEqual(mockCoords);
        expect(generatedEvent.button).toBe(MouseButton.LEFT);
        expect(generatedEvent.type).toBe(clickType);
    });
});
