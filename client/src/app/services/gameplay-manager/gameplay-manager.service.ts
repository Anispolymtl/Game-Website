import { Injectable } from '@angular/core';
import { Coords, Player } from '@common/interfaces';

@Injectable({
    providedIn: 'root'
})
export class GameplayManagerService {
    private playerCoords: Map<Player, Coords>

    constructor() {}
}
