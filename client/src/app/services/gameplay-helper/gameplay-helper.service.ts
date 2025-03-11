import { Injectable } from '@angular/core';
import { Coords, ValidMove } from '@common/interfaces';

@Injectable({
    providedIn: 'root',
})
export class GameplayHelperService {
    getValidMovesArray(validMoves: Record<string, ValidMove>): Coords[] {
        return Object.values(validMoves).map((move) => move.coords);
    }

    toString(coords: Coords): string {
        return `${coords.x}-${coords.y}`;
    }

    isEqual(a: Coords, b: Coords): boolean {
        return a.x === a.x && b.y === b.y;
    }
}
