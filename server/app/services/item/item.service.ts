import { RoomInfo } from '@app-server/classes/room-info/roomInfo';
import { ITEM_TYPE_TITLE, ItemType } from '@common/constants';
import { Coords, ItemPickedUpResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ItemService {

    handleItemPickup(roomInfo: RoomInfo, playerId: string, coords: Coords): void {
        const tile = roomInfo.getBoardTile(coords);
        const player = roomInfo.getPlayer(playerId);

        if (tile.item !== ItemType.NONE && tile.item !== ItemType.START) {
            if (player.inventory.length < 2) {
                player.inventory.push(tile.item);

                if (tile.item === ItemType.FLAG) {
                    player.hasFlag = true;
                }

                roomInfo.emitToRoom(SocketEvent.itemPickedUp, {
                    player: player.name,
                    itemType: tile.item.toString(),
                    itemName: ITEM_TYPE_TITLE[tile.item],
                });
                tile.item = ItemType.NONE;
                roomInfo.emitToRoom(SocketEvent.itemRemoved, coords);
                roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, player, playerId);
            } else {
                this.handleInventoryFull(roomInfo, playerId, coords);
            }
        }
    }

    handleInventoryFull(roomInfo: RoomInfo, playerId: string, coords: Coords): void {
        const tile = roomInfo.getBoardTile(coords);
        const itemPickedUp: ItemPickedUpResponse = { type: tile.item, coords };

        roomInfo.emitToPlayer(SocketEvent.inventoryFull, itemPickedUp, playerId);
    }

    // handleItemEffect(roomInfo: RoomInfo, playerId: string, item: ItemType): void {

    // }

    handleItemRejection(roomInfo: RoomInfo, item: ItemPickedUpResponse, playerId: string): void {
        const tile = roomInfo.getBoardTile(item.coords);
        const player = roomInfo.getPlayer(playerId);
        const droppedItem: ItemPickedUpResponse = { type: item.rejected, coords: item.coords };

        if (item.rejected && item.type !== item.rejected) {
            const index = player.inventory.findIndex((slotItem) => slotItem === item.rejected);

            if (index !== -1) {
                droppedItem.type = player.inventory[index];
                player.inventory[index] = item.type;

                if (item.type === ItemType.FLAG) {
                    player.hasFlag = true;
                } else if (droppedItem.type === ItemType.FLAG) {
                    player.hasFlag = false;
                }
            }
        }
        tile.item = droppedItem.type;
        roomInfo.emitToRoom(SocketEvent.itemAdded, droppedItem);
        roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, player, playerId);
    }

}
