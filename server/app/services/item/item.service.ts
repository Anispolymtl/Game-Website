import { RoomInfo } from '@app-server/classes/room-info/roomInfo';
import { directions } from '@app-server/constants/constants';
import { ItemType } from '@common/constants';
import { Coords, ItemPickedUpResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';
import { HelperService } from '@app-server/services/helper/helper.service';

@Injectable()
export class ItemService {

    constructor(
        private readonly helper: HelperService) {}

    handleItemPickup(roomInfo: RoomInfo, playerId: string, coords: Coords): void {
        const tile = roomInfo.getBoardTile(coords);
        const player = roomInfo.getPlayer(playerId);

        if (tile.item !== ItemType.NONE && tile.item !== ItemType.START) {
            if (player.inventory.length < 2) {
                player.inventory.push(tile.item);

                if (tile.item === ItemType.FLAG) {
                    player.hasFlag = true;
                }

                if (tile.item === ItemType.ATTR1 || tile.item === ItemType.ATTR2) {
                    this.handleTypeOneItemEffect(roomInfo, playerId, tile.item, true);
                }

                tile.item = ItemType.NONE;
                roomInfo.emitToRoom(SocketEvent.itemRemoved, coords);
                roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, player, playerId);

                // ajouter le emit du journal de la salle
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

    handleTypeTwoItemEffect(attacker: Player, defender: Player, add: boolean): void {
        console.log('handleTypeTwoItemEffect', attacker.name, defender.name, add);
        if(attacker.inventory.includes(ItemType.COND1)) {
            if(add) {
                attacker.attributes.attack += 2 
            } else {
                attacker.attributes.attack -= 2;
            }
        }
        
        if(defender.inventory.includes(ItemType.COND2)) {
            if(add) {
                defender.attributes.defense += 2;
            } else {
                defender.attributes.defense -= 2;
            }
        }
    }

    handleItemRejection(roomInfo: RoomInfo, item: ItemPickedUpResponse, playerId: string): void {
        const tile = roomInfo.getBoardTile(item.coords);
        const player = roomInfo.getPlayer(playerId);
        const droppedItem: ItemPickedUpResponse = { type: item.rejected, coords: item.coords };

        if (item.rejected && item.type !== item.rejected) {
            const index = player.inventory.findIndex((slotItem) => slotItem === item.rejected);

            if (index !== -1) {
                droppedItem.type = player.inventory[index];
                player.inventory[index] = item.type;

                if (droppedItem.type === ItemType.ATTR1 || droppedItem.type === ItemType.ATTR2) {
                    this.handleTypeOneItemEffect(roomInfo, playerId, item.rejected, false);
                }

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

    handleItemsDrop(roomInfo: RoomInfo, playerId: string): void {
        const playerData = roomInfo.getPlayerData(playerId);
        for (const item of playerData.player.inventory) {
            if (item === ItemType.NONE) continue;

            const nearestFreeCoords = this.findNearestFreeTile(roomInfo, playerData.coords.current, playerData.player.id);

            if (nearestFreeCoords) {
                const tile = roomInfo.getBoardTile(nearestFreeCoords);
                tile.item = item;
                roomInfo.emitToRoom(SocketEvent.itemAdded, { type: item, coords: nearestFreeCoords });
            }
        }
        playerData.player.inventory.splice(0, playerData.player.inventory.length);
        roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, playerData.player, playerId);
    }

    private handleTypeOneItemEffect(roomInfo: RoomInfo, playerId: string, item: ItemType, add: boolean): void {
        const player = roomInfo.getPlayer(playerId);

        if (item === ItemType.ATTR1 && add) {
            player.attributes.movement += 1;
            player.attributes.attack += 1;
        } else if (item === ItemType.ATTR1 && !add) {
            player.attributes.movement -= 1;
            player.attributes.attack -= 1;
        } else if (item === ItemType.ATTR2 && add) {
            player.attributes.movement -= 1;
            player.attributes.defense += 2;
        } else if (item === ItemType.ATTR2 && !add) {
            player.attributes.movement += 1;
            player.attributes.defense -= 2;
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

            for (const direction of Object.values(directions)) {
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


}
