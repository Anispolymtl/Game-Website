import { PlayerCoords } from '@app-server/constants/interfaces';
import { Coords, Player } from '@common/interfaces';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GameplayService {
    playerCoords: Map<Player, PlayerCoords>;

    validateMove(start: Coords, end: Coords) {

    }
}
