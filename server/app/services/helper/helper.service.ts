import { GameBoardTile } from '@app-server/constants/interfaces';
import { BoardTile } from '@app-server/model/database/board-tile.schema';
import { BoardSizeKey, VALID_BOARD_SIZES } from '@common/constants';
import { ItemType, TileType } from '@common/enums';
import { Coords, ValidMove } from '@common/interfaces';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HelperService {

    isBoardEmpty(board: BoardTile[][]): boolean {
        return board.length === 1 && board[0].length === 0;
    }

    getInitializedItemRecord<T>(initializeFunc: () => T): Record<ItemType, T> {
        const newRecord = {} as Record<ItemType, T>;

        for (const itemType of Object.values(ItemType)) {
            if (typeof itemType === 'number') {
                newRecord[itemType] = initializeFunc();
            }
        }

        return newRecord;
    }

    toString(coords: Coords): string {
        return `${coords.x}-${coords.y}`;
    }

    isValidCoord(coords: Coords, sizeKey: BoardSizeKey): boolean {
        const size = VALID_BOARD_SIZES[sizeKey];
        return coords.x >= 0 && coords.x < size[0] && coords.y >= 0 && coords.y < size[0];
    }

    reconstructPath(end: Coords, validMoves: Record<string, ValidMove>): Coords[] {
        const path: Coords[] = [];
        let validMove = validMoves[this.toString(end)];

        while (validMove) {
            path.push(validMove.coords);
            if (validMove.previous) validMove = validMoves[this.toString(validMove.previous)];
            else break;
        }

        return path.reverse();
    }

    shuffleArray<T>(arr: T[]): T[] {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }

        return arr;
    }

    addCoords(coords: Coords, other: Coords): Coords {
        return { x: coords.x + other.x, y: coords.y + other.y };
    }

    isTileDoor(type: TileType): boolean {
        return type === TileType.DOOR || type === TileType.OPENED_DOOR;
    }

    reverseDoorState(type: TileType): TileType {
        return type === TileType.DOOR ? TileType.OPENED_DOOR : TileType.DOOR;
    }

    isGameTileFree(tile: GameBoardTile, playerId?: string): boolean {
        const noOtherPlayer = !tile.playerId || (playerId && playerId === tile.playerId);
        const noItem = tile.item === ItemType.NONE || tile.item === ItemType.START;
        return noOtherPlayer && noItem && this.isTileWalkable(tile.type);
    }

    private isTileWalkable(type: TileType): boolean {
        return type !== TileType.WALL && type !== TileType.DOOR;
    }
}
