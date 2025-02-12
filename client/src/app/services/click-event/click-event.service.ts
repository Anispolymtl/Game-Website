import { Injectable } from '@angular/core';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { ClickType, MouseButton } from '@common/constants';
import { Coords } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class ClickEventService {
    pressedMouseButton: MouseButton;

    constructor() {
        this.pressedMouseButton = MouseButton.NONE;
    }

    generateClickEvent(clickType: ClickType, coords: Coords): TileClickEvent {
        const clickEvent: TileClickEvent = {
            coords: { ...coords },
            button: this.pressedMouseButton,
            type: clickType,
        };
        return clickEvent;
    }
}
