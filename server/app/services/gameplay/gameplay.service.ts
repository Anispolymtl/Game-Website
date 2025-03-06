import { PlayerCoords } from '@app-server/constants/interfaces';
import { ItemType, TileType } from '@common/constants';
import { BoardTile, Coords, Player } from '@common/interfaces';
import { Injectable } from '@nestjs/common';
import { HelperService } from '../helper/helper.service';

@Injectable()
export class GameplayService {
    private playerCoords: Map<Player, PlayerCoords>;
    private roomBoards: Record<string, BoardTile[][]>

    constructor(private readonly helper: HelperService) {}

    validateMove(start: Coords, end: Coords) {

    }

    setPlayer() {
        this.roomBoards['0000'] = Array.from({ length: 10 }, () =>
            Array.from({ length: 10 }, () => ({ type: TileType.BASE, item: ItemType.NONE }))
        );

        this.roomBoards['0000'][4][4].avatar = 1;
    }
}
