import { ClickType, MouseButton } from '@common/constants';
import { Coords } from '@common/interfaces';

export interface TileClickEvent {
    coords: Coords;
    button: MouseButton;
    type: ClickType;
}
