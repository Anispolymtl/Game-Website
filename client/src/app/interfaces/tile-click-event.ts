import { MouseButton } from '@common/constants';
import { ClickType } from 'src/constants';
import { Coords } from './coords';

export interface TileClickEvent {
    coords: Coords;
    button: MouseButton;
    type: ClickType;
}
