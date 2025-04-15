import { ClickType, MouseButton } from '@common/enums';
import { Coords } from '@common/interfaces';

export interface TileClickEvent {
    coords: Coords;
    button: MouseButton;
    type: ClickType;
}
