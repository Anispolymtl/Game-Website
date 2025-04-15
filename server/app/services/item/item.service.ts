import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { DIRECTIONS, ITEM_BONUS_ONE, ITEM_BONUS_TWO } from '@app-server/constants/constants';
import { GameBoardTile, PlayerData } from '@app-server/constants/interfaces';
import { HelperService } from '@app-server/services/helper/helper.service';
import { ITEM_TYPE_TITLE } from '@common/constants';
import { ItemType } from '@common/enums';
import { Coords, ItemPickedUpResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ItemService {

    constructor(
        private readonly helper: HelperService) {}

    handleItemPickup(roomInfo: RoomInfo, playerId: string, coords: Coords): void {
        const tile = roomInfo.getBoardTile(coords);
        if (!tile) return;
        const player = roomInfo.getPlayer(playerId);
        if (!player) return;

        if (tile.item !== ItemType.NONE && tile.item !== ItemType.START) {
            if (player.inventory.length < 2) {
                this.pickupItem(roomInfo, player, tile, coords);
            } else {
                this.handleInventoryFull(roomInfo, playerId, coords);
            }
        }
    }

    handleInventoryFull(roomInfo: RoomInfo, playerId: string, coords: Coords): void {
        const tile = roomInfo.getBoardTile(coords);
        if (!tile) return;
        const itemPickedUp: ItemPickedUpResponse = { type: tile.item, coords };

        roomInfo.emitToPlayer(SocketEvent.InventoryFull, itemPickedUp, playerId);
    }

    handleItemRejection(roomInfo: RoomInfo, item: ItemPickedUpResponse, playerId: string): void {
        const tile = roomInfo.getBoardTile(item.coords);
        if (!tile) return;
        const player = roomInfo.getPlayer(playerId);
        if (!player) return;
        const droppedItem: ItemPickedUpResponse = { type: item.rejected, coords: item.coords };

        if (item.rejected && item.type !== item.rejected) {
            this.rejectItem(roomInfo, player, item, droppedItem);
        }
        tile.item = droppedItem.type;
        roomInfo.emitToRoom(SocketEvent.ItemAdded, droppedItem);
        roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, player, playerId);
        roomInfo.emitToRoom(SocketEvent.UpdatePlayersList, roomInfo.getPlayerList());
    }

    handleItemsDrop(roomInfo: RoomInfo, playerId: string): void {
        const playerData = roomInfo.getPlayerData(playerId);
        if (!playerData) return;

        this.dropAllItems(roomInfo, playerData);

        playerData.player.inventory.splice(0, playerData.player.inventory.length);
        roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, playerData.player, playerId);
        roomInfo.emitToRoom(SocketEvent.UpdatePlayersList, roomInfo.getPlayerList());
    }

    handleCondItemEffect(attacker: Player, defender: Player, add: boolean): void {
        if (attacker.inventory.includes(ItemType.CONDITION1)) {
            if (add) {
                attacker.attributes.attack += ITEM_BONUS_TWO;
            } else {
                attacker.attributes.attack -= ITEM_BONUS_TWO;
            }
        }

        if (defender.inventory.includes(ItemType.CONDITION2)) {
            if (add) {
                defender.attributes.defense += ITEM_BONUS_TWO;
            } else {
                defender.attributes.defense -= ITEM_BONUS_TWO;
            }
        }
    }

    handleFUNCTION2ItemEffect(roomInfo: RoomInfo, playerId: string): boolean {
        const player = roomInfo.getPlayer(playerId);
        if (player.inventory.includes(ItemType.FUNCTION2)) {
            return true;
        }
        return false;
    }


    private handleAttrItemEffect(roomInfo: RoomInfo, playerId: string, item: ItemType, add: boolean): void {
        const player = roomInfo.getPlayer(playerId);

        if (item === ItemType.ATTRIBUTE1 && add) {
            player.attributes.movement += ITEM_BONUS_ONE;
            player.attributes.attack += ITEM_BONUS_ONE;
        } else if (item === ItemType.ATTRIBUTE1 && !add) {
            player.attributes.movement -= ITEM_BONUS_ONE;
            player.attributes.attack -= ITEM_BONUS_ONE;
        } else if (item === ItemType.ATTRIBUTE2 && add) {
            player.attributes.movement -= ITEM_BONUS_ONE;
            player.attributes.defense += ITEM_BONUS_TWO;
        } else if (item === ItemType.ATTRIBUTE2 && !add) {
            player.attributes.movement += ITEM_BONUS_ONE;
            player.attributes.defense -= ITEM_BONUS_TWO;
        }
    }

    private findNearestFreeTile(roomInfo: RoomInfo, coords: Coords, playerId: string): Coords {
        const queue: Coords[] = [];
        const visited = new Set<string>();
        queue.push(coords);
        visited.add(this.helper.toString(coords));

        while (queue.length > 0) {
            const currentCoords = queue.shift();

            if (this.helper.isGameTileFree(roomInfo.getBoardTile(currentCoords), playerId)) {
                return currentCoords;
            }

            for (const direction of Object.values(DIRECTIONS)) {
                const newCoords = this.helper.addCoords(currentCoords, direction);
                const newKey = this.helper.toString(newCoords);

                if (this.helper.isValidCoord(newCoords, roomInfo.boardSize) && !visited.has(newKey)) {
                    queue.push(newCoords);
                    visited.add(newKey);
                }
            }
        }
        return null;
    }

    private pickupItem(roomInfo: RoomInfo, player: Player, tile: GameBoardTile, coords: Coords): void {
        player.inventory.push(tile.item);
        if (tile.item === ItemType.FLAG) {
            player.hasFlag = true;
            roomInfo.emitToRoom(SocketEvent.UpdatePlayersList, roomInfo.getPlayerList());
        }

        if (tile.item === ItemType.ATTRIBUTE1 || tile.item === ItemType.ATTRIBUTE2) {
            this.handleAttrItemEffect(roomInfo, player.id, tile.item, true);
        }

        roomInfo.emitToRoom(SocketEvent.ItemPickedUp, {
            player: player.name,
            itemType: tile.item.toString(),
            itemName: ITEM_TYPE_TITLE[tile.item],
        });
        tile.item = ItemType.NONE;
        roomInfo.emitToRoom(SocketEvent.ItemRemoved, coords);
        roomInfo.emitToPlayer(SocketEvent.UpdateCurrentPlayer, player, player.id);
    }

    private rejectItem(roomInfo: RoomInfo, player: Player, item: ItemPickedUpResponse, droppedItem: ItemPickedUpResponse): void {
        const index = player.inventory.findIndex((slotItem) => slotItem === item.rejected);

        if (index !== -1) {
            droppedItem.type = player.inventory[index];
            player.inventory[index] = item.type;

            if (droppedItem.type === ItemType.ATTRIBUTE1 || droppedItem.type === ItemType.ATTRIBUTE2) {
                this.handleAttrItemEffect(roomInfo, player.id, item.rejected, false);
            }

            if (item.type === ItemType.FLAG) {
                player.hasFlag = true;
            } else if (droppedItem.type === ItemType.FLAG) {
                player.hasFlag = false;
            }
        }
    }

    private dropAllItems(roomInfo: RoomInfo, playerData: PlayerData): void {
        for (const item of playerData.player.inventory) {
            if (item === ItemType.NONE) continue;

            if (item === ItemType.ATTRIBUTE1 || item === ItemType.ATTRIBUTE2) {
                this.handleAttrItemEffect(roomInfo, playerData.player.id, item, false);
            }

            if (item === ItemType.FLAG) {
                playerData.player.hasFlag = false;
            }

            const nearestFreeCoords = this.findNearestFreeTile(roomInfo, playerData.coords.current, playerData.player.id);

            if (nearestFreeCoords) {
                const tile = roomInfo.getBoardTile(nearestFreeCoords);
                tile.item = item;
                roomInfo.emitToRoom(SocketEvent.ItemAdded, { type: item, coords: nearestFreeCoords });
            }
        }
    }

}
