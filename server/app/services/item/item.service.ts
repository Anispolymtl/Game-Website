import { RoomInfo } from '@app-server/classes/room-info/roomInfo';
import { GameBoardTile } from '@app-server/constants/interfaces';
import { ItemType } from '@common/constants';
import { Coords, ItemPickedUpResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ItemService {

    handleItemPickup(roomInfo: RoomInfo, playerId: string, coords: Coords): void {
        const tile = roomInfo.getBoardTile(coords);
        const player = roomInfo.getPlayer(playerId);
        // console.log('[handleItemPickup] Attempting to pick up item on tile:', tile, "for player ", player.name);

        if (tile.item === ItemType.FLAG) {
            this.handleFlagPickup(roomInfo, playerId, coords, tile, player);
            return;
        }

        if (tile.item !== ItemType.NONE && tile.item !== ItemType.START) {
            if (player.inventory.length < 2) {
                player.inventory.push(tile.item);
                //  console.log('[handleItemPickup] Item picked up:', tile.item, 'by player:', player.name);
                tile.item = ItemType.NONE;

                // Informer tous les joueurs de la disparition de l'item sur la tuile et update le currentPlayer
                roomInfo.emitToRoom(SocketEvent.itemRemoved, coords);
                roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, player, playerId);
                //  console.log('[handleItemPickup] Inventory updated for player:', player.name, 'New inventory:', roomInfo.getPlayer(playerId).inventory);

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
            }
        }
        tile.item = droppedItem.type;
        roomInfo.emitToRoom(SocketEvent.itemAdded, droppedItem);
        roomInfo.emitToPlayer(SocketEvent.updateCurrentPlayer, player, playerId);
    }


    private handleFlagPickup(roomInfo: RoomInfo, playerId: string, coords: Coords, tile: GameBoardTile, player: Player): void {
        // console.log('[handleFlagPickup] Attempting to pick up flag');

        if (player.inventory.length < 2) {
            // Mettre à jour l'inventaire et l'état du joueur
            player.inventory.push(tile.item);
            player.hasFlag = true;

            const pickedFlag = tile.item;
            // console.log('[handleFlagPickup] Flag picked up by player:', player.name);

            // Mettre à jour la tuile
            tile.item = ItemType.NONE;
            // console.log('[handleFlagPickup] Flag removed from tile at coords:', coords);

            // Informer tous les joueurs de la disparition du flag
            roomInfo.emitToRoom(SocketEvent.itemRemoved, coords);

            // Informer le joueur qui a ramassé le flag
            roomInfo.emitToPlayer(SocketEvent.itemPickedUp, {
                item: pickedFlag,
                coords,
                playerId
            }, playerId);

            // Informer tous les joueurs qu'un joueur a le flag
            roomInfo.emitToRoom(SocketEvent.flagPickedUp, {
                playerId,
                coords
            });

            // console.log('[handleFlagPickup] Player inventory after pickup:', player.inventory);
        } else {
            // console.log('[handleFlagPickup] Inventory full, cannot pick up flag');
            roomInfo.emitToPlayer(SocketEvent.inventoryFull, {
                item: tile.item,
                coords
            }, playerId);
        }
    }
}
