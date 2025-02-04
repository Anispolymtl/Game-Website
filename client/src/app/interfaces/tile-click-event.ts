import { MouseButton, ClickType } from '@common/constants';
import { Coords } from './coords';

export interface TileClickEvent {
    coords: Coords;
    button: MouseButton;
    type: ClickType;
}
